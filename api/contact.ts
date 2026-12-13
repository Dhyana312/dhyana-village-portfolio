import { metric } from '@vercel/functions';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseClient } from './_lib/supabaseServer.ts';
import {
  checkRateLimit,
  computeDedupeHash,
  getAnonymizedClientKey,
  isValidEmail,
  normalizeDeviceType,
  sanitizeReferrerHost,
  sanitizeSessionId,
  sanitizeText,
  verifyEmailDomainDeliverable,
} from './_lib/security.ts';
import {
  sendOwnerNotificationEmail,
  sendVisitorAcknowledgementEmail,
  type EmailPayloadInput,
  type EmailSendResult,
} from './_lib/email.ts';
import { recordSessionAndEvent } from './_lib/analyticsStore.ts';

export interface ContactHandlerDeps {
  getSupabase?: () => SupabaseClient;
  verifyEmailDomain?: (email: string) => Promise<{ valid: boolean; reason?: string }>;
  sendOwnerEmail?: (input: EmailPayloadInput) => Promise<EmailSendResult>;
  sendVisitorEmail?: (
    input: Pick<EmailPayloadInput, 'visitorName' | 'visitorEmail'>
  ) => Promise<EmailSendResult>;
  skipRateLimit?: boolean;
}

export async function handleContactPost(
  request: Request,
  deps: ContactHandlerDeps = {}
): Promise<Response> {
  const startedAt = performance.now();

  try {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return Response.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    // 1. Spam protection: honeypot & instant-submit bot check
    const honeypot = sanitizeText(body.website, 120);
    if (honeypot.length > 0) {
      metric('portfolio.contact.submitted', 1, { outcome: 'spam_honeypot' });
      return Response.json(
        { ok: false, error: 'Submission blocked by spam protection.' },
        { status: 400 }
      );
    }

    if (typeof body.loadedAt === 'number' && Number.isFinite(body.loadedAt)) {
      const elapsedMs = Date.now() - body.loadedAt;
      if (elapsedMs >= 0 && elapsedMs < 800) {
        metric('portfolio.contact.submitted', 1, { outcome: 'spam_too_fast' });
        return Response.json(
          { ok: false, error: 'Please wait a moment before sending your message.' },
          { status: 400 }
        );
      }
    }

    // 2. Server-side validation
    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 254).toLowerCase();
    const subject = sanitizeText(body.subject, 200);
    const message = sanitizeText(body.message, 5000);

    if (name.length < 2) {
      return Response.json(
        { ok: false, error: 'Please enter your full name (at least 2 characters).' },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return Response.json(
        { ok: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // Check mail domain reachability when running live (or when an explicit verifier is injected)
    const shouldVerifyDomain = Boolean(deps.verifyEmailDomain) || !deps.sendOwnerEmail;
    if (shouldVerifyDomain) {
      const verifier = deps.verifyEmailDomain ?? verifyEmailDomainDeliverable;
      const domainCheck = await verifier(email);
      if (!domainCheck.valid) {
        return Response.json(
          {
            ok: false,
            error: domainCheck.reason || 'Please enter a valid deliverable email address.',
          },
          { status: 400 }
        );
      }
    }

    if (message.length < 5) {
      return Response.json(
        { ok: false, error: 'Please write a message (at least 5 characters).' },
        { status: 400 }
      );
    }

    let supabase: SupabaseClient;
    try {
      supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
    } catch (err) {
      console.error('Contact Supabase configuration error:', err);
      metric('portfolio.contact.submitted', 1, { outcome: 'config_error' });
      return Response.json(
        {
          ok: false,
          error: 'Contact storage is not configured on the server yet. Please try again later.',
        },
        { status: 503 }
      );
    }

    // 3. Rate limit check (max 5 submissions per 15 minutes per anonymized client key)
    if (!deps.skipRateLimit) {
      const clientBucket = getAnonymizedClientKey(request, 'contact');
      const rate = await checkRateLimit(supabase, clientBucket, 5, 15 * 60 * 1000);
      if (!rate.allowed) {
        metric('portfolio.contact.submitted', 1, { outcome: 'rate_limited' });
        return Response.json(
          {
            ok: false,
            error: `Too many messages sent recently. Please retry in ${rate.retryAfterSec} seconds.`,
          },
          { status: 429 }
        );
      }
    }

    // 4. Prevent duplicate submissions & duplicate emails on rapid retries (10-minute window)
    const dedupeHash = computeDedupeHash(email, message);
    const tenMinutesAgoIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    const { data: existingRow } = await supabase
      .from('contact_messages')
      .select('id, owner_email_status, visitor_email_status, created_at')
      .eq('dedupe_hash', dedupeHash)
      .gte('created_at', tenMinutesAgoIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingRow) {
      metric('portfolio.contact.submitted', 1, { outcome: 'deduplicated' });
      return Response.json(
        {
          ok: true,
          deduplicated: true,
          messageId: existingRow.id,
          ownerEmailStatus: existingRow.owner_email_status,
          visitorEmailStatus: existingRow.visitor_email_status,
        },
        { status: 200 }
      );
    }

    const sessionId = sanitizeSessionId(body.sessionId);
    const receivedAtIso = new Date().toISOString();

    // 5. Save contact message securely in Supabase FIRST
    const { data: inserted, error: insertError } = await supabase
      .from('contact_messages')
      .insert({
        name,
        email,
        subject,
        message,
        status: 'new',
        created_at: receivedAtIso,
        updated_at: receivedAtIso,
        owner_email_status: 'pending',
        visitor_email_status: 'pending',
        owner_email_error: null,
        visitor_email_error: null,
        session_id: sessionId,
        dedupe_hash: dedupeHash,
      })
      .select('id, created_at')
      .single();

    if (insertError || !inserted) {
      console.error('Failed to save contact message to Supabase:', insertError);
      metric('portfolio.contact.submitted', 1, { outcome: 'db_error' });
      return Response.json(
        {
          ok: false,
          error: 'Could not save your message right now. Please try again in a moment.',
        },
        { status: 500 }
      );
    }

    // Best-effort analytics tracking (does not fail the saved contact submission)
    if (sessionId) {
      const deviceType = normalizeDeviceType(body.deviceType, request.headers.get('user-agent'));
      const referrer = sanitizeReferrerHost(body.referrer, request.url);
      void recordSessionAndEvent(supabase, {
        sessionId,
        eventType: 'contact_submit',
        pageSection: 'connect',
        deviceType,
        referrer,
      }).catch((err) => {
        console.error('Contact analytics event failed:', err);
      });
    }

    // 6. Send owner notification FIRST, then visitor thank-you acknowledgement SECOND
    const sendOwner = deps.sendOwnerEmail ?? sendOwnerNotificationEmail;
    const sendVisitor = deps.sendVisitorEmail ?? sendVisitorAcknowledgementEmail;

    const ownerRes = await sendOwner({
      visitorName: name,
      visitorEmail: email,
      subject,
      message,
      receivedAtIso,
    });

    const visitorRes = await sendVisitor({
      visitorName: name,
      visitorEmail: email,
    });

    // 7. Record exact individual email delivery outcomes in Supabase
    const { error: statusUpdateError } = await supabase
      .from('contact_messages')
      .update({
        owner_email_status: ownerRes.status,
        visitor_email_status: visitorRes.status,
        owner_email_error: ownerRes.error,
        visitor_email_error: visitorRes.error,
        updated_at: new Date().toISOString(),
      })
      .eq('id', inserted.id);

    if (statusUpdateError) {
      console.error('Failed updating email statuses for contact message:', statusUpdateError);
    }

    metric('portfolio.contact.submitted', 1, {
      outcome: 'saved',
      owner_email: ownerRes.status,
      visitor_email: visitorRes.status,
    });

    return Response.json(
      {
        ok: true,
        messageId: inserted.id,
        createdAt: inserted.created_at,
        ownerEmailStatus: ownerRes.status,
        visitorEmailStatus: visitorRes.status,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Unexpected error in /api/contact:', err);
    metric('portfolio.contact.submitted', 1, { outcome: 'error' });
    return Response.json(
      { ok: false, error: 'An unexpected error occurred while sending your message.' },
      { status: 500 }
    );
  } finally {
    metric('portfolio.contact.duration_ms', performance.now() - startedAt);
  }
}

export async function POST(request: Request): Promise<Response> {
  return handleContactPost(request);
}
