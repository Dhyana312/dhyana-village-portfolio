import type { SupabaseClient } from '@supabase/supabase-js';
import type { DeviceType } from './security.ts';

export type SupportedAnalyticsEvent =
  | 'portfolio_visit'
  | 'section_view'
  | 'resume_download'
  | 'resume_download_click'
  | 'contact_submit';

export interface RecordAnalyticsInput {
  sessionId: string;
  eventType: SupportedAnalyticsEvent;
  pageSection?: string | null;
  resumeVersion?: string | null;
  deviceType: DeviceType;
  referrer: string;
}

/**
 * Upserts an anonymous visitor session (without IP/fingerprinting) and
 * records an analytics event into Supabase.
 */
export async function recordSessionAndEvent(
  supabase: SupabaseClient,
  input: RecordAnalyticsInput
): Promise<void> {
  const nowIso = new Date().toISOString();

  const { error: sessionError } = await supabase.from('anonymous_sessions').upsert(
    {
      session_id: input.sessionId,
      last_seen_at: nowIso,
      device_type: input.deviceType,
      referrer: input.referrer,
    },
    { onConflict: 'session_id' }
  );

  if (sessionError) {
    throw new Error(`Failed to upsert anonymous session: ${sessionError.message}`);
  }

  const { error: eventError } = await supabase.from('analytics_events').insert({
    session_id: input.sessionId,
    event_type: input.eventType,
    page_section: input.pageSection ?? null,
    resume_version: input.resumeVersion ?? null,
    device_type: input.deviceType,
    referrer: input.referrer,
    created_at: nowIso,
  });

  if (eventError) {
    throw new Error(`Failed to insert analytics event: ${eventError.message}`);
  }
}
