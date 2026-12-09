import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdminSession } from '../_lib/auth.ts';
import {
  sendOwnerNotificationEmail,
  sendVisitorAcknowledgementEmail,
  type EmailPayloadInput,
  type EmailSendResult,
} from '../_lib/email.ts';
import { sanitizeText } from '../_lib/security.ts';
import { getServerSupabaseClient } from '../_lib/supabaseServer.ts';

const VALID_STATUSES = new Set(['new', 'read', 'replied']);

function parseDateFilter(value: string | null, endOfDay = false): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return `${value}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`;
}

export interface AdminMessagesDeps {
  getSupabase?: () => SupabaseClient;
  sendOwnerEmail?: (input: EmailPayloadInput) => Promise<EmailSendResult>;
  sendVisitorEmail?: (
    input: Pick<EmailPayloadInput, 'visitorName' | 'visitorEmail'>
  ) => Promise<EmailSendResult>;
}

export async function handleAdminMessagesGet(
  request: Request,
  deps: AdminMessagesDeps = {}
): Promise<Response> {
  const session = requireAdminSession(request);
  if (!session) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
    const url = new URL(request.url);
    const statusFilter = sanitizeText(url.searchParams.get('status'), 20);
    const searchQ = sanitizeText(url.searchParams.get('q'), 120).toLowerCase();
    const fromIso = parseDateFilter(url.searchParams.get('from'), false);
    const toIso = parseDateFilter(url.searchParams.get('to'), true);

    let query = supabase
      .from('contact_messages')
      .select(
        'id, name, email, subject, message, status, created_at, updated_at, owner_email_status, visitor_email_status, owner_email_error, visitor_email_error'
      )
      .order('created_at', { ascending: false })
      .limit(500);

    if (VALID_STATUSES.has(statusFilter)) {
      query = query.eq('status', statusFilter);
    }
    if (fromIso) {
      query = query.gte('created_at', fromIso);
    }
    if (toIso) {
      query = query.lte('created_at', toIso);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Failed fetching contact messages:', error);
      return Response.json({ ok: false, error: 'Failed to load messages.' }, { status: 500 });
    }

    let messages = data || [];
    if (searchQ) {
      messages = messages.filter((m) => {
        const name = String(m.name || '').toLowerCase();
        const email = String(m.email || '').toLowerCase();
        const subject = String(m.subject || '').toLowerCase();
        const body = String(m.message || '').toLowerCase();
        return (
          name.includes(searchQ) ||
          email.includes(searchQ) ||
          subject.includes(searchQ) ||
          body.includes(searchQ)
        );
      });
    }

    return Response.json(
      { ok: true, messages },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Admin messages GET error:', err);
    return Response.json({ ok: false, error: 'Unexpected error loading messages.' }, { status: 500 });
  }
}

export async function handleAdminMessagesPatch(
  request: Request,
  deps: AdminMessagesDeps = {}
): Promise<Response> {
  const session = requireAdminSession(request);
  if (!session) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return Response.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const id = sanitizeText(body.id, 64);
    const status = sanitizeText(body.status, 20);

    if (!id || !VALID_STATUSES.has(status)) {
      return Response.json(
        { ok: false, error: 'Valid message id and status (new, read, replied) are required.' },
        { status: 400 }
      );
    }

    const supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
    const { data, error } = await supabase
      .from('contact_messages')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      console.error('Failed updating message status:', error);
      return Response.json({ ok: false, error: 'Message not found or update failed.' }, { status: 404 });
    }

    return Response.json({ ok: true, message: data }, { status: 200 });
  } catch (err) {
    console.error('Admin messages PATCH error:', err);
    return Response.json({ ok: false, error: 'Failed updating status.' }, { status: 500 });
  }
}

/**
 * Retries only FAILED or PENDING emails for an existing contact_messages row
 * without ever duplicating database records or re-sending already sent emails.
 */
export async function handleAdminMessagesPost(
  request: Request,
  deps: AdminMessagesDeps = {}
): Promise<Response> {
  const session = requireAdminSession(request);
  if (!session) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return Response.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const id = sanitizeText(body.id, 64);
    const target = sanitizeText(body.target, 20) || 'both';
    if (!id) {
      return Response.json({ ok: false, error: 'Message id is required.' }, { status: 400 });
    }

    const supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
    const { data: existing, error: fetchError } = await supabase
      .from('contact_messages')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return Response.json({ ok: false, error: 'Contact message not found.' }, { status: 404 });
    }

    const sendOwner = deps.sendOwnerEmail ?? sendOwnerNotificationEmail;
    const sendVisitor = deps.sendVisitorEmail ?? sendVisitorAcknowledgementEmail;

    const shouldRetryOwner =
      (target === 'both' || target === 'owner') &&
      existing.owner_email_status !== 'sent';
    const shouldRetryVisitor =
      (target === 'both' || target === 'visitor') &&
      existing.visitor_email_status !== 'sent';

    if (!shouldRetryOwner && !shouldRetryVisitor) {
      return Response.json(
        {
          ok: true,
          message: existing,
          note: 'All targeted emails were already delivered.',
        },
        { status: 200 }
      );
    }

    const [ownerRes, visitorRes] = await Promise.all([
      shouldRetryOwner
        ? sendOwner({
            visitorName: existing.name,
            visitorEmail: existing.email,
            subject: existing.subject || '',
            message: existing.message,
            receivedAtIso: existing.created_at,
          })
        : Promise.resolve(null),
      shouldRetryVisitor
        ? sendVisitor({
            visitorName: existing.name,
            visitorEmail: existing.email,
          })
        : Promise.resolve(null),
    ]);

    const patchPayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (ownerRes) {
      patchPayload.owner_email_status = ownerRes.status;
      patchPayload.owner_email_error = ownerRes.error;
    }
    if (visitorRes) {
      patchPayload.visitor_email_status = visitorRes.status;
      patchPayload.visitor_email_error = visitorRes.error;
    }

    const { data: updated, error: updateErr } = await supabase
      .from('contact_messages')
      .update(patchPayload)
      .eq('id', id)
      .select()
      .single();

    if (updateErr || !updated) {
      console.error('Failed saving retried email statuses:', updateErr);
      return Response.json(
        { ok: false, error: 'Retried email but failed saving updated status.' },
        { status: 500 }
      );
    }

    return Response.json({ ok: true, message: updated }, { status: 200 });
  } catch (err) {
    console.error('Admin messages retry POST error:', err);
    return Response.json({ ok: false, error: 'Failed retrying emails.' }, { status: 500 });
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleAdminMessagesGet(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return handleAdminMessagesPatch(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleAdminMessagesPost(request);
}
