import { metric } from '@vercel/functions';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseClient, isSupabaseServerConfigured } from './_lib/supabaseServer.ts';
import {
  normalizeDeviceType,
  sanitizeReferrerHost,
  sanitizeSessionId,
  sanitizeText,
} from './_lib/security.ts';
import { recordSessionAndEvent } from './_lib/analyticsStore.ts';
import { fetchDynamicPortfolio } from './_lib/portfolioRepository.ts';
import { generateResumePdfBuffer } from './_lib/pdfResumeGenerator.ts';

export const RESUME_FILENAME = 'Dhyana_Dave_Resume.pdf';

export interface ResumeHandlerDeps {
  getSupabase?: () => SupabaseClient | null;
}

export async function handleResumeGet(
  request: Request,
  deps: ResumeHandlerDeps = {}
): Promise<Response> {
  try {
    const reqUrl = new URL(request.url);
    const sessionId =
      sanitizeSessionId(reqUrl.searchParams.get('sid')) ??
      sanitizeSessionId(reqUrl.searchParams.get('sessionId'));
    const source = sanitizeText(reqUrl.searchParams.get('source'), 40) || 'hud';
    const deviceType = normalizeDeviceType(
      reqUrl.searchParams.get('device'),
      request.headers.get('user-agent')
    );
    const referrer = sanitizeReferrerHost(
      request.headers.get('referer'),
      request.url
    );

    let supabase: SupabaseClient | null = null;
    if (deps.getSupabase) {
      supabase = deps.getSupabase();
    } else if (isSupabaseServerConfigured()) {
      supabase = getServerSupabaseClient();
    }

    // Always read live published records marked include_in_resume = true without stale caching
    const resumePortfolio = await fetchDynamicPortfolio(supabase, {
      forResume: true,
      bypassCache: true,
    });

    const pdfBuffer = await generateResumePdfBuffer(resumePortfolio);
    if (pdfBuffer.byteLength === 0) {
      metric('portfolio.resume.downloaded', 1, { outcome: 'empty_asset' });
      return Response.json(
        { ok: false, error: 'Generated resume PDF was empty.' },
        { status: 500 }
      );
    }

    const version =
      sanitizeText(reqUrl.searchParams.get('version'), 40) || resumePortfolio.versionTag;

    if (sessionId && supabase) {
      try {
        await recordSessionAndEvent(supabase, {
          sessionId,
          eventType: 'resume_download',
          pageSection: source,
          resumeVersion: version,
          deviceType,
          referrer,
        });
      } catch (err) {
        // Never block resume delivery if analytics logging temporarily fails
        console.error('Failed recording resume_download event:', err);
      }
    }

    metric('portfolio.resume.downloaded', 1, {
      outcome: 'success',
      source,
      data_source: resumePortfolio.source,
    });

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${RESUME_FILENAME}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
        Expires: '0',
        'X-Resume-Version': resumePortfolio.versionTag,
        'X-Content-Source': resumePortfolio.source,
      },
    });
  } catch (err) {
    console.error('Unexpected error in /api/resume:', err);
    metric('portfolio.resume.downloaded', 1, { outcome: 'error' });
    return Response.json(
      { ok: false, error: 'Failed to serve dynamic resume download.' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleResumeGet(request);
}
