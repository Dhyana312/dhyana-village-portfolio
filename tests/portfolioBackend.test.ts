import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { handleContactPost } from '../api/contact.ts';
import { handleAnalyticsPost } from '../api/analytics.ts';
import { handleResumeGet } from '../api/resume.ts';
import { handleAdminLoginPost } from '../api/admin/login.ts';
import { handleAdminOverviewGet } from '../api/admin/overview.ts';
import {
  handleAdminMessagesGet,
  handleAdminMessagesPatch,
  handleAdminMessagesPost,
} from '../api/admin/messages.ts';
import {
  sendOwnerNotificationEmail,
  sendVisitorAcknowledgementEmail,
} from '../api/_lib/email.ts';

interface RowRecord extends Record<string, unknown> {
  id?: string;
}

class InMemorySupabaseMock {
  public tables: Record<string, RowRecord[]> = {
    contact_messages: [],
    anonymous_sessions: [],
    analytics_events: [],
    api_rate_limits: [],
  };
  public failInsertTable: string | null = null;

  public from(tableName: string) {
    const getTables = () => this.tables;
    const getFailInsert = () => this.failInsertTable;
    let operation: 'select' | 'insert' | 'update' | 'upsert' = 'select';
    let payload: RowRecord | RowRecord[] | null = null;
    let filters: Array<(row: RowRecord) => boolean> = [];
    let orderCol: string | null = null;
    let orderAsc = true;
    let maxRows: number | null = null;

    const execute = async (): Promise<{ data: unknown; error: { message: string } | null }> => {
      const store = getTables()[tableName] ?? [];

      if (operation === 'insert') {
        if (getFailInsert() === tableName) {
          return { data: null, error: { message: `Simulated ${tableName} insert failure` } };
        }
        const items = Array.isArray(payload) ? payload : [payload!];
        const inserted = items.map((item) => {
          const row = {
            id: (item.id as string) || crypto.randomUUID(),
            created_at: (item.created_at as string) || new Date().toISOString(),
            ...item,
          };
          store.push(row);
          return row;
        });
        return { data: inserted, error: null };
      }

      if (operation === 'upsert') {
        if (getFailInsert() === tableName) {
          return { data: null, error: { message: `Simulated ${tableName} upsert failure` } };
        }
        const item = payload as RowRecord;
        const existingIdx = store.findIndex(
          (r) =>
            (item.session_id && r.session_id === item.session_id) ||
            (item.bucket_key && r.bucket_key === item.bucket_key)
        );
        if (existingIdx >= 0) {
          store[existingIdx] = { ...store[existingIdx], ...item };
          return { data: [store[existingIdx]], error: null };
        }
        const row = { id: crypto.randomUUID(), ...item };
        store.push(row);
        return { data: [row], error: null };
      }

      if (operation === 'update') {
        const updatedRows: RowRecord[] = [];
        for (let i = 0; i < store.length; i++) {
          if (filters.every((fn) => fn(store[i]))) {
            store[i] = { ...store[i], ...(payload as RowRecord) };
            updatedRows.push(store[i]);
          }
        }
        return { data: updatedRows, error: null };
      }

      let rows = store.filter((r) => filters.every((fn) => fn(r)));
      if (orderCol) {
        const col = orderCol;
        rows = [...rows].sort((a, b) => {
          const va = String(a[col] ?? '');
          const vb = String(b[col] ?? '');
          return orderAsc ? va.localeCompare(vb) : vb.localeCompare(va);
        });
      }
      if (maxRows !== null) {
        rows = rows.slice(0, maxRows);
      }
      return { data: rows, error: null };
    };

    const builder: Record<string, unknown> = {
      select() {
        return builder;
      },
      insert(data: RowRecord | RowRecord[]) {
        operation = 'insert';
        payload = data;
        return builder;
      },
      upsert(data: RowRecord) {
        operation = 'upsert';
        payload = data;
        return builder;
      },
      update(data: RowRecord) {
        operation = 'update';
        payload = data;
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((r) => r[col] === val);
        return builder;
      },
      gte(col: string, val: unknown) {
        filters.push((r) => String(r[col] ?? '') >= String(val));
        return builder;
      },
      lte(col: string, val: unknown) {
        filters.push((r) => String(r[col] ?? '') <= String(val));
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderCol = col;
        orderAsc = opts?.ascending !== false;
        return builder;
      },
      limit(n: number) {
        maxRows = n;
        return builder;
      },
      async single() {
        const res = await execute();
        const arr = (res.data as RowRecord[] | null) ?? [];
        if (res.error) return { data: null, error: res.error };
        if (arr.length === 0) return { data: null, error: { message: 'Not found' } };
        return { data: arr[0], error: null };
      },
      async maybeSingle() {
        const res = await execute();
        const arr = (res.data as RowRecord[] | null) ?? [];
        if (res.error) return { data: null, error: res.error };
        return { data: arr[0] ?? null, error: null };
      },
      then(onFulfilled: (val: unknown) => unknown, onRejected?: (reason: unknown) => unknown) {
        return execute().then(onFulfilled, onRejected);
      },
    };

    return builder;
  }
}

test('Contact validation rejects missing name, invalid email, empty message, and spam honeypot', async () => {
  const db = new InMemorySupabaseMock();

  const missingName = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', email: 'a@b.com', message: 'Hello Dhyana!' }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(missingName.status, 400);

  const invalidEmail = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Aria', email: 'not-an-email', message: 'Hello Dhyana!' }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(invalidEmail.status, 400);

  const emptyMsg = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Aria', email: 'aria@example.com', message: '   ' }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(emptyMsg.status, 400);

  const honeypot = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot',
        email: 'bot@example.com',
        message: 'Spam link',
        website: 'https://spam.example',
      }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(honeypot.status, 400);
  assert.equal(db.tables.contact_messages.length, 0);
});

test('Contact saves to DB, sends owner & visitor emails, deduplicates retries, and handles DB failure cleanly', async () => {
  const db = new InMemorySupabaseMock();
  let ownerCalls = 0;
  let visitorCalls = 0;

  const validRes = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Riya Patel',
        email: 'riya@example.com',
        subject: 'BI Analyst Opportunity',
        message: 'Loved your 3D village portfolio! Would love to chat about an opening.',
        sessionId: 'sess_1234567890',
        deviceType: 'desktop',
        referrer: 'https://www.linkedin.com/in/dhyana',
      }),
    }),
    {
      getSupabase: () => db as unknown as SupabaseClient,
      skipRateLimit: true,
      sendOwnerEmail: async () => {
        ownerCalls += 1;
        return { status: 'sent', providerId: 'email_owner_1', error: null };
      },
      sendVisitorEmail: async () => {
        visitorCalls += 1;
        return { status: 'sent', providerId: 'email_visitor_1', error: null };
      },
    }
  );

  assert.equal(validRes.status, 201);
  const json = (await validRes.json()) as Record<string, unknown>;
  assert.equal(json.ok, true);
  assert.equal(json.ownerEmailStatus, 'sent');
  assert.equal(json.visitorEmailStatus, 'sent');
  assert.equal(ownerCalls, 1);
  assert.equal(visitorCalls, 1);
  assert.equal(db.tables.contact_messages.length, 1);
  assert.equal(db.tables.contact_messages[0].status, 'new');
  assert.equal(db.tables.contact_messages[0].owner_email_status, 'sent');
  assert.equal(db.tables.contact_messages[0].visitor_email_status, 'sent');

  // Duplicate retry prevents duplicate row & duplicate email
  const dupRes = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Riya Patel',
        email: 'riya@example.com',
        subject: 'BI Analyst Opportunity',
        message: 'Loved your 3D village portfolio! Would love to chat about an opening.',
      }),
    }),
    {
      getSupabase: () => db as unknown as SupabaseClient,
      skipRateLimit: true,
      sendOwnerEmail: async () => {
        ownerCalls += 1;
        return { status: 'sent', providerId: 'x', error: null };
      },
      sendVisitorEmail: async () => {
        visitorCalls += 1;
        return { status: 'sent', providerId: 'y', error: null };
      },
    }
  );
  assert.equal(dupRes.status, 200);
  assert.equal(db.tables.contact_messages.length, 1);
  assert.equal(ownerCalls, 1);
  assert.equal(visitorCalls, 1);

  // DB failure returns 500 and never fires email
  db.failInsertTable = 'contact_messages';
  const dbFailRes = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Another User',
        email: 'another@example.com',
        message: 'Testing database failure protection',
      }),
    }),
    {
      getSupabase: () => db as unknown as SupabaseClient,
      skipRateLimit: true,
      sendOwnerEmail: async () => {
        ownerCalls += 1;
        return { status: 'sent', providerId: 'x', error: null };
      },
    }
  );
  assert.equal(dbFailRes.status, 500);
  assert.equal(ownerCalls, 1);
});

test('Independent email failures are recorded accurately and retry avoids duplicate sends', async () => {
  process.env.ADMIN_EMAIL = 'dhyanadave312@gmail.com';
  process.env.ADMIN_PASSWORD = 'super-secure-test-password';
  process.env.ADMIN_SESSION_SECRET = '0123456789abcdef0123456789abcdef';

  const db = new InMemorySupabaseMock();

  const res = await handleContactPost(
    new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kabir',
        email: 'kabir@example.com',
        subject: 'Collaboration',
        message: 'Hello Dhyana, let us collaborate on a Power BI project.',
      }),
    }),
    {
      getSupabase: () => db as unknown as SupabaseClient,
      skipRateLimit: true,
      sendOwnerEmail: async () => ({
        status: 'failed',
        providerId: null,
        error: 'Domain not verified in Resend',
      }),
      sendVisitorEmail: async () => ({
        status: 'sent',
        providerId: 'msg_visitor_ok',
        error: null,
      }),
    }
  );

  assert.equal(res.status, 201);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.ownerEmailStatus, 'failed');
  assert.equal(body.visitorEmailStatus, 'sent');
  assert.equal(db.tables.contact_messages[0].owner_email_error, 'Domain not verified in Resend');

  // Admin login + selective retry (should retry ONLY owner email, NOT visitor email)
  const loginRes = await handleAdminLoginPost(
    new Request('https://example.com/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'dhyanadave312@gmail.com',
        password: 'super-secure-test-password',
      }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(loginRes.status, 200);
  const cookieHeader = loginRes.headers.get('set-cookie')!.split(';')[0];

  let retriedOwner = 0;
  let retriedVisitor = 0;

  const retryRes = await handleAdminMessagesPost(
    new Request('https://example.com/api/admin/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: cookieHeader,
      },
      body: JSON.stringify({ id: body.messageId, target: 'both' }),
    }),
    {
      getSupabase: () => db as unknown as SupabaseClient,
      sendOwnerEmail: async () => {
        retriedOwner += 1;
        return { status: 'sent', providerId: 'retried_owner_1', error: null };
      },
      sendVisitorEmail: async () => {
        retriedVisitor += 1;
        return { status: 'sent', providerId: 'should_not_run', error: null };
      },
    }
  );

  assert.equal(retryRes.status, 200);
  assert.equal(retriedOwner, 1);
  assert.equal(retriedVisitor, 0);
  assert.equal(db.tables.contact_messages[0].owner_email_status, 'sent');
  assert.equal(db.tables.contact_messages[0].owner_email_error, null);
});

test('Email templates enforce owner recipient, replyTo, subject, and verified sender handling', async () => {
  const sentPayloads: Array<Record<string, unknown>> = [];
  const mockClient = {
    emails: {
      async send(payload: Record<string, unknown>) {
        sentPayloads.push(payload);
        return { data: { id: 're_mock_123' }, error: null };
      },
    },
  };

  const ownerRes = await sendOwnerNotificationEmail(
    {
      visitorName: 'Meera Shah',
      visitorEmail: 'meera@example.com',
      subject: 'Internship Inquiry',
      message: 'Hi Dhyana!',
      receivedAtIso: '2026-12-09T06:00:00.000Z',
    },
    {
      resendClient: mockClient,
      emailFrom: 'Dhyana Portfolio <noreply@example.com>',
      ownerEmail: 'dhyanadave312@gmail.com',
    }
  );

  assert.equal(ownerRes.status, 'sent');
  assert.equal(sentPayloads[0].subject, 'New Portfolio Message – Meera Shah');
  assert.equal(sentPayloads[0].replyTo, 'meera@example.com');
  assert.equal(sentPayloads[0].from, 'Dhyana Portfolio <noreply@example.com>');
  assert.deepEqual(sentPayloads[0].to, ['dhyanadave312@gmail.com']);

  const visitorRes = await sendVisitorAcknowledgementEmail(
    { visitorName: 'Meera Shah', visitorEmail: 'meera@example.com' },
    {
      resendClient: mockClient,
      emailFrom: 'Dhyana Portfolio <noreply@example.com>',
      ownerEmail: 'dhyanadave312@gmail.com',
    }
  );

  assert.equal(visitorRes.status, 'sent');
  assert.equal(sentPayloads[1].subject, 'Thank You for Contacting Dhyana!');
  assert.ok(String(sentPayloads[1].text).includes('Dhyana Dave 🌸'));

  // Missing EMAIL_FROM reports accurate failed status rather than claiming sent
  const unconfigured = await sendOwnerNotificationEmail(
    {
      visitorName: 'Test',
      visitorEmail: 't@example.com',
      subject: '',
      message: 'Hello',
      receivedAtIso: new Date().toISOString(),
    },
    { apiKey: 're_test', emailFrom: '' }
  );
  assert.equal(unconfigured.status, 'failed');
  assert.match(String(unconfigured.error), /EMAIL_FROM/);
});

test('Analytics events, resume download tracking, admin auth gate, search, and status updates', async () => {
  process.env.ADMIN_EMAIL = 'dhyanadave312@gmail.com';
  process.env.ADMIN_PASSWORD = 'super-secure-test-password';
  process.env.ADMIN_SESSION_SECRET = '0123456789abcdef0123456789abcdef';

  const db = new InMemorySupabaseMock();

  // Visit & section analytics
  const visitRes = await handleAnalyticsPost(
    new Request('https://example.com/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'anon_session_abc123',
        eventType: 'portfolio_visit',
        pageSection: 'entrance',
        deviceType: 'mobile',
        referrer: 'https://github.com/Dhyana312',
      }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(visitRes.status, 201);

  const sectionRes = await handleAnalyticsPost(
    new Request('https://example.com/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'anon_session_abc123',
        eventType: 'section_view',
        pageSection: 'projects',
        deviceType: 'mobile',
      }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(sectionRes.status, 201);

  // Tracked resume download
  const resumeRes = await handleResumeGet(
    new Request(
      'https://example.com/api/resume?sid=anon_session_abc123&version=2026-v1&device=mobile&source=top_bar'
    ),
    {
      getSupabase: () => db as unknown as SupabaseClient,
      fetchPdf: async () =>
        new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
          status: 200,
          headers: { 'Content-Type': 'application/pdf' },
        }),
    }
  );
  assert.equal(resumeRes.status, 200);
  assert.equal(resumeRes.headers.get('content-type'), 'application/pdf');
  assert.ok(
    db.tables.analytics_events.some(
      (e) => e.event_type === 'resume_download' && e.resume_version === '2026-v1'
    )
  );

  // Unauthorized admin endpoints MUST return 401
  const unauthOverview = await handleAdminOverviewGet(
    new Request('https://example.com/api/admin/overview'),
    { getSupabase: () => db as unknown as SupabaseClient }
  );
  assert.equal(unauthOverview.status, 401);

  const unauthMessages = await handleAdminMessagesGet(
    new Request('https://example.com/api/admin/messages'),
    { getSupabase: () => db as unknown as SupabaseClient }
  );
  assert.equal(unauthMessages.status, 401);

  // Invalid password MUST fail
  const badLogin = await handleAdminLoginPost(
    new Request('https://example.com/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dhyanadave312@gmail.com', password: 'wrong-password' }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(badLogin.status, 401);

  // Seed message & login cleanly
  db.tables.contact_messages.push({
    id: 'msg-1',
    name: 'Devansh',
    email: 'devansh@example.com',
    subject: 'Portfolio Praise',
    message: 'Great work!',
    status: 'new',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    owner_email_status: 'sent',
    visitor_email_status: 'sent',
    owner_email_error: null,
    visitor_email_error: null,
  });

  const goodLogin = await handleAdminLoginPost(
    new Request('https://example.com/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'dhyanadave312@gmail.com',
        password: 'super-secure-test-password',
      }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient, skipRateLimit: true }
  );
  assert.equal(goodLogin.status, 200);
  const cookie = goodLogin.headers.get('set-cookie')!.split(';')[0];

  const authOverview = await handleAdminOverviewGet(
    new Request('https://example.com/api/admin/overview', {
      headers: { cookie },
    }),
    { getSupabase: () => db as unknown as SupabaseClient }
  );
  assert.equal(authOverview.status, 200);
  const overviewJson = (await authOverview.json()) as {
    overview: { totalVisits: number; uniqueVisitors: number; resumeDownloads: number; mostVisitedSection: string };
  };
  assert.equal(overviewJson.overview.totalVisits, 1);
  assert.equal(overviewJson.overview.uniqueVisitors, 1);
  assert.equal(overviewJson.overview.resumeDownloads, 1);
  assert.equal(overviewJson.overview.mostVisitedSection, 'projects');

  // Search messages & update status
  const searchRes = await handleAdminMessagesGet(
    new Request('https://example.com/api/admin/messages?q=devansh&status=new', {
      headers: { cookie },
    }),
    { getSupabase: () => db as unknown as SupabaseClient }
  );
  assert.equal(searchRes.status, 200);
  const searchJson = (await searchRes.json()) as { messages: Array<{ id: string }> };
  assert.equal(searchJson.messages.length, 1);

  const patchRes = await handleAdminMessagesPatch(
    new Request('https://example.com/api/admin/messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify({ id: 'msg-1', status: 'replied' }),
    }),
    { getSupabase: () => db as unknown as SupabaseClient }
  );
  assert.equal(patchRes.status, 200);
  assert.equal(db.tables.contact_messages[0].status, 'replied');
});
