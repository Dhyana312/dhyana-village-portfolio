import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { SupabaseClient } from '@supabase/supabase-js';
import { inflateSync } from 'node:zlib';
import {
  clearPortfolioCache,
  fetchDynamicPortfolio,
} from '../api/_lib/portfolioRepository.ts';
import { generateResumePdfBuffer } from '../api/_lib/pdfResumeGenerator.ts';
import { handlePortfolioGet } from '../api/portfolio.ts';
import { handleResumeGet } from '../api/resume.ts';
import { handleContactPost } from '../api/contact.ts';
import { createPortfolioServerApp } from '../server/src/app.ts';

interface MockTables {
  profile_settings: Record<string, unknown>[];
  skill_categories: Record<string, unknown>[];
  experiences: Record<string, unknown>[];
  projects: Record<string, unknown>[];
  education_entries: Record<string, unknown>[];
  certifications: Record<string, unknown>[];
  volunteering_entries: Record<string, unknown>[];
}

function createMockDynamicSupabase(tables: MockTables): SupabaseClient {
  return {
    from(tableName: string) {
      let rows = [...((tables as unknown as Record<string, Record<string, unknown>[]>)[tableName] ?? [])];
      const filters: Array<(r: Record<string, unknown>) => boolean> = [];
      const orders: Array<{ col: string; asc: boolean }> = [];
      let limitCount: number | null = null;

      const chain = {
        select() {
          return chain;
        },
        eq(col: string, val: unknown) {
          filters.push((r) => r[col] === val);
          return chain;
        },
        order(col: string, opts?: { ascending?: boolean }) {
          orders.push({ col, asc: opts?.ascending !== false });
          return chain;
        },
        limit(count: number) {
          limitCount = count;
          return chain;
        },
        then(resolve: (value: { data: Record<string, unknown>[]; error: null }) => void) {
          let result = rows.filter((r) => filters.every((fn) => fn(r)));
          for (const { col, asc } of [...orders].reverse()) {
            result.sort((a, b) => {
              const av = a[col];
              const bv = b[col];
              if (av === bv) return 0;
              if (av == null) return 1;
              if (bv == null) return -1;
              const cmp = av < bv ? -1 : 1;
              return asc ? cmp : -cmp;
            });
          }
          if (limitCount !== null) {
            result = result.slice(0, limitCount);
          }
          resolve({ data: result, error: null });
        },
      };

      return chain;
    },
  } as unknown as SupabaseClient;
}

/**
 * Extracts readable ASCII/WinAnsi text from PDFKit uncompressed/FlateDecode streams
 * to verify dynamically generated resume PDFs contain selectable text matching DB updates.
 */
function extractSelectablePdfText(pdfBuf: Buffer): string {
  const rawLatin = pdfBuf.toString('latin1');
  const pieces: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(rawLatin)) !== null) {
    const streamBytes = Buffer.from(match[1], 'latin1');
    try {
      const inflated = inflateSync(streamBytes).toString('latin1');
      pieces.push(inflated);
    } catch {
      pieces.push(match[1]);
    }
  }
  const combined = pieces.join('\n');
  const literalStrings = [...combined.matchAll(/\(([^()]*)\)\s*Tj/g)].map((m) => m[1]);
  const hexStrings = [...combined.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map((m) =>
    Buffer.from(m[1], 'hex').toString('latin1')
  );
  const tjArrays = [...combined.matchAll(/\[(.*?)\]\s*TJ/g)].map((m) => {
    const innerLiterals = [...m[1].matchAll(/\(([^()]*)\)/g)].map((x) => x[1]).join('');
    const innerHex = [...m[1].matchAll(/<([0-9A-Fa-f]+)>/g)]
      .map((x) => Buffer.from(x[1], 'hex').toString('latin1'))
      .join('');
    return innerLiterals + innerHex;
  });
  return [...literalStrings, ...hexStrings, ...tjArrays, rawLatin].join(' ');
}

function buildSampleTables(): MockTables {
  return {
    profile_settings: [
      {
        id: 'prof-1',
        village_title: "Dhyana's Village Trail",
        owner_name: 'Dhyana Dave',
        role_badge: 'CS Student · Data Analytics & TechOps Explorer',
        professional_summary: 'Dynamic summary directly managed in Supabase.',
        location_label: 'Vadodara, Gujarat, India',
        phone: '+91 7016400259',
        email: 'dhyanadave312@gmail.com',
        linkedin_url: 'https://www.linkedin.com/in/dhyana-dave-ba3871320/',
        github_url: 'https://github.com/Dhyana312',
        closing_note: 'Let us connect!',
        is_published: true,
        updated_at: '2026-12-12T10:00:00.000Z',
      },
    ],
    skill_categories: [
      {
        id: 'sk-1',
        slug: 'programming',
        title: 'Programming',
        resume_label: 'Programming Languages',
        bed_label: 'Sunlit Seedbed',
        accent_color: '#F4C542',
        plant_kind: 'sunflower',
        items: ['Python', 'SQL', 'TypeScript'],
        display_order: 1,
        is_published: true,
        include_in_resume: true,
      },
      {
        id: 'sk-hidden',
        slug: 'draft-skills',
        title: 'Draft Skills',
        resume_label: 'Draft Skills',
        items: ['SecretDraftTech'],
        display_order: 2,
        is_published: false,
        include_in_resume: true,
      },
    ],
    experiences: [
      {
        id: 'exp-1',
        title: 'Power BI Intern',
        company: 'Borosil Renewables Limited',
        resume_company: 'Borosil Renewables',
        timeline: 'June 2026 - July 2026',
        resume_timeline: 'June 2026',
        location: 'Ankleshwar, Gujarat, India',
        resume_location: 'India',
        highlights: ['Built KPI dashboards and automated Power Query reporting.'],
        tools_used: ['Power BI', 'DAX'],
        display_order: 1,
        is_published: true,
        include_in_resume: true,
      },
    ],
    projects: [
      {
        id: 'proj-1',
        slug: 'streamindia',
        code: 'PROJECT A',
        title: 'StreamIndia – OTT Churn & User Engagement Analytics',
        timeline: 'July 2026 – August 2026',
        category: 'Data Analytics',
        description: 'Analyzed 15K+ OTT subscribers.',
        highlights: ['Built a 3-page Power BI dashboard with DAX KPIs.'],
        technologies: ['Python', 'Power BI'],
        github_url: 'https://github.com/Dhyana312/StreamIndia-Churn-Analytics',
        accent_color: '#F4C542',
        display_order: 1,
        is_published: true,
        include_in_resume: true,
      },
      {
        id: 'proj-web-only',
        slug: 'village-experiment',
        code: 'PROJECT B',
        title: 'Web Only Experiment Project',
        timeline: '2026',
        category: 'Experimental',
        description: 'Shown on website only, excluded from resume.',
        highlights: ['Interactive village-only showcase item.'],
        technologies: ['Three.js'],
        display_order: 2,
        is_published: true,
        include_in_resume: false,
      },
    ],
    education_entries: [
      {
        id: 'edu-1',
        institution: 'GSFC University, Vadodara, Gujarat',
        resume_institution: 'GSFC University',
        degree: 'B.Tech in Computer Science and Engineering',
        location: 'Vadodara, Gujarat',
        expected_graduation: '2027',
        cgpa: '7.55',
        display_order: 1,
        is_published: true,
        include_in_resume: true,
      },
    ],
    certifications: [
      {
        id: 'cert-1',
        title: 'Cloud Computing – NPTEL, IIT Madras',
        issuer: 'NPTEL',
        display_order: 1,
        is_published: true,
        include_in_resume: true,
      },
    ],
    volunteering_entries: [
      {
        id: 'vol-1',
        role: 'Volunteer',
        organization: 'Vibrant Gujarat Research Conference (VGRC)',
        period: '2026',
        location: 'Gujarat, India',
        display_order: 1,
        is_published: true,
        include_in_resume: true,
      },
    ],
  };
}

test('Dynamic portfolio respects is_published, include_in_resume, and updates ATS PDF live', async () => {
  clearPortfolioCache();
  const tables = buildSampleTables();
  const mockSupabase = createMockDynamicSupabase(tables);

  const webRes = await handlePortfolioGet(new Request('http://localhost/api/portfolio?fresh=1'), {
    getSupabase: () => mockSupabase,
  });
  assert.equal(webRes.status, 200);
  const webJson = (await webRes.json()) as {
    source: string;
    versionTag: string;
    projects: Array<{ title: string }>;
    skillCategories: Array<{ name: string }>;
    education: Array<{ cgpa: string }>;
  };

  assert.equal(webJson.source, 'supabase');
  assert.equal(webJson.skillCategories.length, 1);
  assert.equal(webJson.projects.length, 2);
  assert.equal(webJson.education[0].cgpa, '7.55');

  const resumeRes1 = await handleResumeGet(new Request('http://localhost/api/resume'), {
    getSupabase: () => mockSupabase,
  });
  assert.equal(resumeRes1.status, 200);
  assert.equal(resumeRes1.headers.get('content-type'), 'application/pdf');
  assert.match(resumeRes1.headers.get('cache-control') || '', /no-store/);
  const version1 = resumeRes1.headers.get('x-resume-version');
  const pdf1 = Buffer.from(await resumeRes1.arrayBuffer());
  assert.equal(pdf1.subarray(0, 5).toString('ascii'), '%PDF-');

  const text1 = extractSelectablePdfText(pdf1);
  assert.match(text1, /Dynamic summary directly managed in Supabase/);
  assert.match(text1, /7\.55/);
  assert.match(text1, /StreamIndia/);
  assert.doesNotMatch(text1, /Web Only Experiment Project/);
  assert.doesNotMatch(text1, /SecretDraftTech/);

  // Simulate editing Supabase Table Editor directly: update CGPA + add new project & cert
  tables.education_entries[0].cgpa = '8.12';
  tables.projects.push({
    id: 'proj-3',
    slug: 'ai-ops-monitor',
    code: 'PROJECT C',
    title: 'AutoOps Telemetry Pipeline',
    timeline: 'September 2026',
    category: 'Automation',
    description: 'Automated TechOps anomaly monitoring pipeline.',
    highlights: ['Reduced manual triage latency by 45% using Python pipelines.'],
    technologies: ['Python', 'PostgreSQL'],
    display_order: 3,
    is_published: true,
    include_in_resume: true,
  });

  const resumeRes2 = await handleResumeGet(new Request('http://localhost/api/resume'), {
    getSupabase: () => mockSupabase,
  });
  const version2 = resumeRes2.headers.get('x-resume-version');
  const pdf2 = Buffer.from(await resumeRes2.arrayBuffer());
  const text2 = extractSelectablePdfText(pdf2);

  assert.notEqual(version1, version2);
  assert.match(text2, /8\.12/);
  assert.match(text2, /AutoOps Telemetry Pipeline/);
});

test('Dynamic PDF gracefully spills onto page 2 when content overflows 1 page', async () => {
  clearPortfolioCache();
  const tables = buildSampleTables();
  for (let i = 1; i <= 14; i++) {
    tables.projects.push({
      id: `extra-${i}`,
      title: `Extended Portfolio Case Study ${i} – Enterprise Telemetry & Analytics`,
      timeline: `Month ${i} 2026`,
      description: `Detailed multi-bullet summary for project ${i}.`,
      highlights: [
        `Designed distributed telemetry ingestion pipeline ${i} handling millions of events per day.`,
        `Built executive KPI dashboards and automated alerting rules across cloud services ${i}.`,
      ],
      display_order: 10 + i,
      is_published: true,
      include_in_resume: true,
    });
  }
  const payload = await fetchDynamicPortfolio(createMockDynamicSupabase(tables), {
    forResume: true,
    bypassCache: true,
  });
  const pdfBuf = await generateResumePdfBuffer(payload);
  const pageMatches = pdfBuf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? [];
  assert.ok(pageMatches.length >= 2, `Expected >=2 pages, got ${pageMatches.length}`);
});

test('Standalone Express backend serves health, dynamic routes, validation, and cache revalidation', async () => {
  const app = createPortfolioServerApp();
  const server = app.listen(0);
  try {
    const addr = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean; service: string };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.service, 'dhyana-village-portfolio-api');

    const [portfolioRes, projectsRes, skillsRes, expRes, eduRes, resumeRes, revalRes] =
      await Promise.all([
        fetch(`${baseUrl}/api/portfolio`),
        fetch(`${baseUrl}/api/projects`),
        fetch(`${baseUrl}/api/skills`),
        fetch(`${baseUrl}/api/experience`),
        fetch(`${baseUrl}/api/education`),
        fetch(`${baseUrl}/api/resume`),
        fetch(`${baseUrl}/api/cache/revalidate`, { method: 'POST' }),
      ]);

    assert.equal(portfolioRes.status, 200);
    assert.equal(projectsRes.status, 200);
    assert.equal(skillsRes.status, 200);
    assert.equal(expRes.status, 200);
    assert.equal(eduRes.status, 200);
    assert.equal(resumeRes.status, 200);
    assert.equal(resumeRes.headers.get('content-type'), 'application/pdf');
    assert.equal(revalRes.status, 200);

    const badContactRes = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad-email', message: 'hi' }),
    });
    assert.equal(badContactRes.status, 400);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Contact validates deliverable email domain first, saves, sends owner email before visitor thank-you email', async () => {
  const tables = buildSampleTables();
  const insertedRows: Record<string, unknown>[] = [];
  const updatedRows: Record<string, unknown>[] = [];
  const callOrder: string[] = [];

  const mockSupabase = {
    from(table: string) {
      return {
        select() { return this; },
        eq() { return this; },
        gte() { return this; },
        order() { return this; },
        limit() { return this; },
        maybeSingle: async () => ({ data: null, error: null }),
        insert(row: Record<string, unknown>) {
          if (table === 'contact_messages') {
            insertedRows.push(row);
          }
          return {
            select() {
              return {
                single: async () => ({
                  data: { id: 'msg-seq-1', created_at: row.created_at },
                  error: null,
                }),
              };
            },
          };
        },
        update(patch: Record<string, unknown>) {
          updatedRows.push(patch);
          return {
            eq: async () => ({ error: null }),
          };
        },
      };
    },
  } as unknown as SupabaseClient;
  void tables;

  // 1. Undeliverable domain rejected before DB save or email send
  const invalidDomainRes = await handleContactPost(
    new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Prem Patel',
        email: 'prem@invalid-domain.test',
        message: 'Testing email domain validation.',
      }),
    }),
    {
      getSupabase: () => mockSupabase,
      skipRateLimit: true,
      verifyEmailDomain: async () => ({
        valid: false,
        reason: 'Email domain could not be verified. Please double-check your email address.',
      }),
      sendOwnerEmail: async () => {
        callOrder.push('should-not-run');
        return { status: 'sent', providerId: '1', error: null };
      },
      sendVisitorEmail: async () => ({ status: 'sent', providerId: '2', error: null }),
    }
  );
  assert.equal(invalidDomainRes.status, 400);
  assert.equal(insertedRows.length, 0);
  assert.equal(callOrder.length, 0);

  // 2. Valid domain saves, sends owner email FIRST, then sends visitor thank-you email SECOND
  const okRes = await handleContactPost(
    new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Prem Patel',
        email: 'pspatel4105@gmail.com',
        subject: 'Hello Dhyana',
        message: 'Great portfolio!',
      }),
    }),
    {
      getSupabase: () => mockSupabase,
      skipRateLimit: true,
      verifyEmailDomain: async () => ({ valid: true }),
      sendOwnerEmail: async () => {
        callOrder.push('owner_start');
        await new Promise((r) => setTimeout(r, 10));
        callOrder.push('owner_done');
        return { status: 'sent', providerId: 'own-1', error: null };
      },
      sendVisitorEmail: async () => {
        callOrder.push('visitor_start');
        return { status: 'sent', providerId: 'vis-1', error: null };
      },
    }
  );
  assert.equal(okRes.status, 201);
  assert.deepEqual(callOrder, ['owner_start', 'owner_done', 'visitor_start']);
  assert.equal(insertedRows.length, 1);
  assert.equal(updatedRows[0].owner_email_status, 'sent');
  assert.equal(updatedRows[0].visitor_email_status, 'sent');
});
