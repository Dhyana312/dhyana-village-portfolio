import { metric } from '@vercel/functions';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseClient } from './_lib/supabaseServer.ts';
import {
  checkRateLimit,
  getAnonymizedClientKey,
  normalizeDeviceType,
  sanitizeReferrerHost,
  sanitizeSessionId,
  sanitizeText,
} from './_lib/security.ts';
import {
  recordSessionAndEvent,
  type SupportedAnalyticsEvent,
} from './_lib/analyticsStore.ts';

const VALID_EVENTS = new Set<SupportedAnalyticsEvent>([
  'portfolio_visit',
  'section_view',
  'resume_download',
  'resume_download_click',
  'contact_submit',
]);

const VALID_SECTIONS = new Set([
  'entrance',
  'welcome',
  'skills',
  'experience',
  'projects',
  'education',
  'connect',
]);

export interface AnalyticsHandlerDeps {
  getSupabase?: () => SupabaseClient;
  skipRateLimit?: boolean;
}

export async function handleAnalyticsPost(
  request: Request,
  deps: AnalyticsHandlerDeps = {}
): Promise<Response> {
  try {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return Response.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const sessionId = sanitizeSessionId(body.sessionId);
    const eventType = sanitizeText(body.eventType, 40) as SupportedAnalyticsEvent;
    const rawSection = sanitizeText(body.pageSection, 40);
    const pageSection = rawSection && VALID_SECTIONS.has(rawSection) ? rawSection : null;
    const resumeVersion = sanitizeText(body.resumeVersion, 60) || null;
    const deviceType = normalizeDeviceType(body.deviceType, request.headers.get('user-agent'));
    const referrer = sanitizeReferrerHost(body.referrer, request.url);

    if (!sessionId || !VALID_EVENTS.has(eventType)) {
      return Response.json(
        { ok: false, error: 'Valid sessionId and eventType are required.' },
        { status: 400 }
      );
    }

    let supabase: SupabaseClient;
    try {
      supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
    } catch (err) {
      console.error('Analytics Supabase config error:', err);
      return Response.json({ ok: false, error: 'Analytics unavailable.' }, { status: 503 });
    }

    if (!deps.skipRateLimit) {
      const bucket = getAnonymizedClientKey(request, 'analytics');
      const rate = await checkRateLimit(supabase, bucket, 80, 60 * 1000);
      if (!rate.allowed) {
        return Response.json({ ok: false, error: 'Rate limit exceeded.' }, { status: 429 });
      }
    }

    await recordSessionAndEvent(supabase, {
      sessionId,
      eventType,
      pageSection,
      resumeVersion,
      deviceType,
      referrer,
    });

    metric('portfolio.analytics.recorded', 1, { event_type: eventType });
    return Response.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error('Analytics handler error:', err);
    metric('portfolio.analytics.recorded', 1, { outcome: 'error' });
    return Response.json({ ok: false, error: 'Failed to record analytics event.' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  return handleAnalyticsPost(request);
}
