-- ============================================================================
-- Dhyana's Village Trail — Portfolio Contact & Analytics Schema + RLS
-- Run this migration in your Supabase SQL Editor (Dashboard -> SQL Editor -> Run)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Table 1: contact_messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  email TEXT NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 254),
  subject TEXT NOT NULL DEFAULT '' CHECK (char_length(subject) <= 200),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 2 AND 5000),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  owner_email_status TEXT NOT NULL DEFAULT 'pending' CHECK (owner_email_status IN ('pending', 'sent', 'failed', 'skipped')),
  visitor_email_status TEXT NOT NULL DEFAULT 'pending' CHECK (visitor_email_status IN ('pending', 'sent', 'failed', 'skipped')),
  owner_email_error TEXT,
  visitor_email_error TEXT,
  session_id TEXT,
  dedupe_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON public.contact_messages (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status
  ON public.contact_messages (status);

CREATE INDEX IF NOT EXISTS idx_contact_messages_email
  ON public.contact_messages (email);

CREATE INDEX IF NOT EXISTS idx_contact_messages_dedupe
  ON public.contact_messages (dedupe_hash, created_at DESC);

-- ----------------------------------------------------------------------------
-- Table 2: anonymous_sessions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.anonymous_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE CHECK (char_length(trim(session_id)) BETWEEN 8 AND 128),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_type TEXT CHECK (device_type IN ('desktop', 'tablet', 'mobile') OR device_type IS NULL),
  referrer TEXT
);

CREATE INDEX IF NOT EXISTS idx_anonymous_sessions_last_seen
  ON public.anonymous_sessions (last_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_anonymous_sessions_device
  ON public.anonymous_sessions (device_type);

-- ----------------------------------------------------------------------------
-- Table 3: analytics_events
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL REFERENCES public.anonymous_sessions(session_id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'portfolio_visit',
      'section_view',
      'resume_download',
      'resume_download_click',
      'contact_submit'
    )
  ),
  page_section TEXT,
  resume_version TEXT,
  device_type TEXT CHECK (device_type IN ('desktop', 'tablet', 'mobile') OR device_type IS NULL),
  referrer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type
  ON public.analytics_events (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_session_id
  ON public.analytics_events (session_id);

CREATE INDEX IF NOT EXISTS idx_analytics_events_page_section
  ON public.analytics_events (page_section)
  WHERE page_section IS NOT NULL;

-- ----------------------------------------------------------------------------
-- Table 4: api_rate_limits (salted SHA-256 client hashes only — never raw IPs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 1,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_rate_limits_window
  ON public.api_rate_limits (window_started_at);

-- ----------------------------------------------------------------------------
-- Phase 3: Strict Row Level Security (RLS)
-- Public browser keys (anon/publishable) CANNOT read or insert directly.
-- All public submissions & analytics go through server-side Vercel Functions
-- authenticated with SUPABASE_SECRET_KEY.
-- ----------------------------------------------------------------------------
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymous_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.contact_messages FROM anon, authenticated;
REVOKE ALL ON TABLE public.anonymous_sessions FROM anon, authenticated;
REVOKE ALL ON TABLE public.analytics_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.api_rate_limits FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON TABLE public.contact_messages TO service_role;
GRANT ALL ON TABLE public.anonymous_sessions TO service_role;
GRANT ALL ON TABLE public.analytics_events TO service_role;
GRANT ALL ON TABLE public.api_rate_limits TO service_role;

DROP POLICY IF EXISTS "deny_all_contact_messages" ON public.contact_messages;
CREATE POLICY "deny_all_contact_messages"
  ON public.contact_messages
  AS RESTRICTIVE
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_anonymous_sessions" ON public.anonymous_sessions;
CREATE POLICY "deny_all_anonymous_sessions"
  ON public.anonymous_sessions
  AS RESTRICTIVE
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_analytics_events" ON public.analytics_events;
CREATE POLICY "deny_all_analytics_events"
  ON public.analytics_events
  AS RESTRICTIVE
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_api_rate_limits" ON public.api_rate_limits;
CREATE POLICY "deny_all_api_rate_limits"
  ON public.api_rate_limits
  AS RESTRICTIVE
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);
