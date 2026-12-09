import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdminSession } from '../_lib/auth.ts';
import { getServerSupabaseClient } from '../_lib/supabaseServer.ts';

interface AnalyticsRow {
  id: string;
  session_id: string;
  event_type: string;
  page_section: string | null;
  resume_version: string | null;
  device_type: string | null;
  referrer: string | null;
  created_at: string;
}

function getIsoWeekStart(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00.000Z`);
  const day = dt.getUTCDay();
  const diffToMon = (day + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - diffToMon);
  return dt.toISOString().slice(0, 10);
}

function parseDateFilter(value: string | null, endOfDay = false): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return `${value}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`;
}

export interface AdminOverviewDeps {
  getSupabase?: () => SupabaseClient;
}

export async function handleAdminOverviewGet(
  request: Request,
  deps: AdminOverviewDeps = {}
): Promise<Response> {
  const session = requireAdminSession(request);
  if (!session) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = deps.getSupabase ? deps.getSupabase() : getServerSupabaseClient();
    const url = new URL(request.url);
    const fromIso = parseDateFilter(url.searchParams.get('from'), false);
    const toIso = parseDateFilter(url.searchParams.get('to'), true);

    let eventsQuery = supabase
      .from('analytics_events')
      .select('id, session_id, event_type, page_section, resume_version, device_type, referrer, created_at')
      .order('created_at', { ascending: false })
      .limit(5000);

    let messagesQuery = supabase
      .from('contact_messages')
      .select('id, status, created_at');

    if (fromIso) {
      eventsQuery = eventsQuery.gte('created_at', fromIso);
      messagesQuery = messagesQuery.gte('created_at', fromIso);
    }
    if (toIso) {
      eventsQuery = eventsQuery.lte('created_at', toIso);
      messagesQuery = messagesQuery.lte('created_at', toIso);
    }

    const [{ data: eventsData, error: eventsErr }, { data: messagesData, error: msgErr }] =
      await Promise.all([eventsQuery, messagesQuery]);

    if (eventsErr) {
      console.error('Admin overview analytics error:', eventsErr);
      return Response.json({ ok: false, error: 'Failed to load analytics.' }, { status: 500 });
    }
    if (msgErr) {
      console.error('Admin overview messages error:', msgErr);
      return Response.json({ ok: false, error: 'Failed to load message counts.' }, { status: 500 });
    }

    const events = (eventsData || []) as AnalyticsRow[];
    const messages = (messagesData || []) as { id: string; status: string; created_at: string }[];

    const uniqueSessions = new Set<string>();
    const sessionDevices = new Map<string, string>();
    const dailyMap = new Map<string, number>();
    const weeklyMap = new Map<string, number>();
    const monthlyMap = new Map<string, number>();
    const resumeDailyMap = new Map<string, number>();
    const sectionMap = new Map<string, number>();

    let totalVisits = 0;
    let resumeDownloads = 0;
    let resumeDownloadClicks = 0;

    for (const ev of events) {
      uniqueSessions.add(ev.session_id);
      if (ev.device_type && !sessionDevices.has(ev.session_id)) {
        sessionDevices.set(ev.session_id, ev.device_type);
      }

      const day = ev.created_at.slice(0, 10);
      const month = ev.created_at.slice(0, 7);

      if (ev.event_type === 'portfolio_visit') {
        totalVisits += 1;
        dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);
        const week = getIsoWeekStart(day);
        weeklyMap.set(week, (weeklyMap.get(week) ?? 0) + 1);
        monthlyMap.set(month, (monthlyMap.get(month) ?? 0) + 1);
      } else if (ev.event_type === 'resume_download') {
        resumeDownloads += 1;
        resumeDailyMap.set(day, (resumeDailyMap.get(day) ?? 0) + 1);
      } else if (ev.event_type === 'resume_download_click') {
        resumeDownloadClicks += 1;
      } else if (ev.event_type === 'section_view' && ev.page_section) {
        sectionMap.set(ev.page_section, (sectionMap.get(ev.page_section) ?? 0) + 1);
      }
    }

    const sectionBreakdown = Array.from(sectionMap.entries())
      .map(([section, views]) => ({ section, views }))
      .sort((a, b) => b.views - a.views);

    const mostVisitedSection = sectionBreakdown[0]?.section ?? null;

    const deviceCounts: Record<'desktop' | 'tablet' | 'mobile', number> = {
      desktop: 0,
      tablet: 0,
      mobile: 0,
    };
    for (const device of sessionDevices.values()) {
      if (device === 'desktop' || device === 'tablet' || device === 'mobile') {
        deviceCounts[device] += 1;
      }
    }

    const toSortedSeries = (map: Map<string, number>, limit: number) =>
      Array.from(map.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-limit)
        .map(([period, count]) => ({ period, count }));

    return Response.json(
      {
        ok: true,
        overview: {
          totalVisits,
          uniqueVisitors: uniqueSessions.size,
          resumeDownloads,
          resumeDownloadClicks,
          contactMessages: messages.length,
          newMessages: messages.filter((m) => m.status === 'new').length,
          mostVisitedSection,
        },
        charts: {
          dailyVisits: toSortedSeries(dailyMap, 30),
          weeklyVisits: toSortedSeries(weeklyMap, 12),
          monthlyVisits: toSortedSeries(monthlyMap, 12),
          resumeDownloadsOverTime: toSortedSeries(resumeDailyMap, 30),
          sectionBreakdown,
          deviceDistribution: deviceCounts,
        },
        recentActivity: events.slice(0, 35),
        resumeDownloadHistory: events
          .filter((e) => e.event_type === 'resume_download' || e.event_type === 'resume_download_click')
          .slice(0, 35),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Admin overview unexpected error:', err);
    return Response.json({ ok: false, error: 'Failed to load admin overview.' }, { status: 500 });
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleAdminOverviewGet(request);
}
