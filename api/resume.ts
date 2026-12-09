import { metric } from '@vercel/functions';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseClient } from './_lib/supabaseServer.ts';
import {
  normalizeDeviceType,
  sanitizeReferrerHost,
  sanitizeSessionId,
  sanitizeText,
} from './_lib/security.ts';
import { recordSessionAndEvent } from './_lib/analyticsStore.ts';

export const RESUME_FILENAME = 'Dhyana_Dave_Resume.pdf';
export const RESUME_VERSION = '2026-v1';

export interface ResumeHandlerDeps {
  getSupabase?: () => SupabaseClient;
  fetchPdf?: (url: string) => Promise<Response>;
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
    const version = sanitizeText(reqUrl.searchParams.get('version'), 40) || RESUME_VERSION;
    const source = sanitizeText(reqUrl.searchParams.get('source'), 40) || 'hud';
    const deviceType = normalizeDeviceType(
      reqUrl.searchParams.get('device'),
      request.headers.get('user-agent')
    );
    const referrer = sanitizeReferrerHost(
      request.headers.get('referer'),
      request.url
    );

    const staticPdfUrl = new URL(`/resume/${RESUME_FILENAME}`, reqUrl.origin).toString();
    const fetcher = deps.fetchPdf ?? ((u: string) => fetch(u));
    const pdfResponse = await fetcher(staticPdfUrl);

    if (!pdfResponse.ok) {
      metric('portfolio.resume.downloaded', 1, { outcome: 'asset_missing' });
      return Response.json(
        { ok: false, error: 'Resume PDF asset could not be retrieved.' },
        { status: 404 }
      );
    }

    const pdfBuffer = await pdfResponse.arrayBuffer();
    if (pdfBuffer.byteLength === 0) {
      metric('portfolio.resume.downloaded', 1, { outcome: 'empty_asset' });
      return Response.json(
        { ok: false, error: 'Resume PDF is empty.' },
        { status: 500 }
      );
    }

    if (sessionId) {
      try {
        const supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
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

    metric('portfolio.resume.downloaded', 1, { outcome: 'success', source });

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${RESUME_FILENAME}"`,
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('Unexpected error in /api/resume:', err);
    metric('portfolio.resume.downloaded', 1, { outcome: 'error' });
    return Response.json(
      { ok: false, error: 'Failed to serve resume download.' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleResumeGet(request);
}
