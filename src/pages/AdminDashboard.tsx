import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getApiUrl } from '../services/portfolioApi';
import {
  AlertCircle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Filter,
  Inbox,
  Laptop,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
  Users,
  X,
} from 'lucide-react';

interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  created_at: string;
  updated_at: string;
  owner_email_status: string;
  visitor_email_status: string;
  owner_email_error: string | null;
  visitor_email_error: string | null;
}

interface TimeBucket {
  period: string;
  count: number;
}

interface AnalyticsEventRecord {
  id: string;
  session_id: string;
  event_type: string;
  page_section: string | null;
  resume_version: string | null;
  device_type: string | null;
  referrer: string | null;
  created_at: string;
}

interface OverviewPayload {
  overview: {
    totalVisits: number;
    uniqueVisitors: number;
    resumeDownloads: number;
    resumeDownloadClicks: number;
    contactMessages: number;
    newMessages: number;
    mostVisitedSection: string | null;
  };
  charts: {
    dailyVisits: TimeBucket[];
    weeklyVisits: TimeBucket[];
    monthlyVisits: TimeBucket[];
    resumeDownloadsOverTime: TimeBucket[];
    sectionBreakdown: { section: string; views: number }[];
    deviceDistribution: { desktop: number; tablet: number; mobile: number };
  };
  recentActivity: AnalyticsEventRecord[];
  resumeDownloadHistory: AnalyticsEventRecord[];
}

const SECTION_LABELS: Record<string, string> = {
  welcome: 'Welcome Cottage (About)',
  skills: 'Skills Garden',
  experience: 'Experience Workshop',
  projects: 'Project Village',
  education: 'Education Library',
  connect: 'Connect Cottage',
  entrance: 'Village Entrance',
  quick_explore: 'Quick Explore Menu',
  top_bar: 'Top HUD Button',
};

function formatDateInput(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

function formatReadableDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function EmailBadge({ label, status }: { label: string; status: string }) {
  const styles =
    status === 'sent'
      ? 'bg-[#36A852]/20 text-[#1D6B31] border-[#21833C]'
      : status === 'failed'
        ? 'bg-[#E96B9A]/25 text-[#8E1B43] border-[#A8204B]'
        : 'bg-[#F4C542]/30 text-[#6D3F20] border-[#8B542F]';

  return (
    <span className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-bold ${styles}`}>
      {label}: {status.toUpperCase()}
    </span>
  );
}

function MiniBarChart({
  title,
  buckets,
  accentColor = '#36A852',
  emptyText = 'No activity in selected range yet.',
}: {
  title: string;
  buckets: TimeBucket[];
  accentColor?: string;
  emptyText?: string;
}) {
  const max = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
      <h3 className="font-editorial text-base font-bold text-[#493323]">{title}</h3>
      {buckets.length === 0 ? (
        <p className="mt-4 text-xs text-[#8B542F]">{emptyText}</p>
      ) : (
        <div className="mt-4 space-y-2">
          {buckets.slice(-10).map((item) => (
            <div key={item.period} className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 font-mono text-[11px] text-[#8B542F]">
                {item.period}
              </span>
              <div className="h-4 flex-1 overflow-hidden border border-[#493323] bg-[#FFF2D5]">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, Math.round((item.count / max) * 100))}%`,
                    backgroundColor: accentColor,
                  }}
                />
              </div>
              <span className="w-8 text-right font-bold text-[#493323]">{item.count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminDashboard() {
  const [authState, setAuthState] = useState<'checking' | 'unconfigured' | 'locked' | 'ready'>(
    'checking'
  );
  const [adminEmail, setAdminEmail] = useState('dhyanadave312@gmail.com');
  const [loginEmail, setLoginEmail] = useState('dhyanadave312@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'read' | 'replied'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visitGranularity, setVisitGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [activeTab, setActiveTab] = useState<'inbox' | 'analytics' | 'resumes'>('inbox');

  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessageRecord | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(getApiUrl('/api/admin/session'), { credentials: 'include' });
        const data = (await res.json().catch(() => null)) as
          | { authenticated?: boolean; configured?: boolean; email?: string }
          | null;

        if (cancelled) return;
        if (res.status === 503 || data?.configured === false) {
          setAuthState('unconfigured');
          return;
        }
        if (res.ok && data?.authenticated) {
          if (data.email) setAdminEmail(data.email);
          setAuthState('ready');
        } else {
          setAuthState('locked');
        }
      } catch {
        if (!cancelled) setAuthState('locked');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadDashboardPayload = useCallback(async () => {
    const rangeParams = new URLSearchParams();
    if (fromDate) rangeParams.set('from', fromDate);
    if (toDate) rangeParams.set('to', toDate);

    const msgParams = new URLSearchParams(rangeParams);
    if (statusFilter !== 'all') msgParams.set('status', statusFilter);
    if (searchQuery.trim()) msgParams.set('q', searchQuery.trim());

    const [overviewRes, messagesRes] = await Promise.all([
      fetch(getApiUrl(`/api/admin/overview?${rangeParams.toString()}`), { credentials: 'include' }),
      fetch(getApiUrl(`/api/admin/messages?${msgParams.toString()}`), { credentials: 'include' }),
    ]);

    return { overviewRes, messagesRes };
  }, [fromDate, toDate, statusFilter, searchQuery]);

  const fetchDashboardData = useCallback(async () => {
    if (authState !== 'ready') return;
    setLoadingData(true);
    setDataError(null);

    try {
      const { overviewRes, messagesRes } = await loadDashboardPayload();

      if (overviewRes.status === 401 || messagesRes.status === 401) {
        setAuthState('locked');
        return;
      }

      const overviewJson = (await overviewRes.json().catch(() => null)) as
        | ({ ok?: boolean; error?: string } & Partial<OverviewPayload>)
        | null;
      const messagesJson = (await messagesRes.json().catch(() => null)) as
        | { ok?: boolean; error?: string; messages?: ContactMessageRecord[] }
        | null;

      if (!overviewRes.ok || !overviewJson?.ok) {
        setDataError(overviewJson?.error || 'Could not load dashboard analytics.');
      } else {
        setOverview(overviewJson as OverviewPayload);
      }

      if (!messagesRes.ok || !messagesJson?.ok) {
        setDataError(messagesJson?.error || 'Could not load contact inbox.');
      } else {
        setMessages(messagesJson.messages || []);
      }
    } catch {
      setDataError('Network error loading dashboard records.');
    } finally {
      setLoadingData(false);
    }
  }, [authState, loadDashboardPayload]);

  useEffect(() => {
    if (authState !== 'ready') return;
    let cancelled = false;

    void (async () => {
      try {
        const { overviewRes, messagesRes } = await loadDashboardPayload();
        if (cancelled) return;

        if (overviewRes.status === 401 || messagesRes.status === 401) {
          setAuthState('locked');
          return;
        }

        const overviewJson = (await overviewRes.json().catch(() => null)) as
          | ({ ok?: boolean; error?: string } & Partial<OverviewPayload>)
          | null;
        const messagesJson = (await messagesRes.json().catch(() => null)) as
          | { ok?: boolean; error?: string; messages?: ContactMessageRecord[] }
          | null;

        if (cancelled) return;
        if (!overviewRes.ok || !overviewJson?.ok) {
          setDataError(overviewJson?.error || 'Could not load dashboard analytics.');
        } else {
          setDataError(null);
          setOverview(overviewJson as OverviewPayload);
        }

        if (!messagesRes.ok || !messagesJson?.ok) {
          setDataError(messagesJson?.error || 'Could not load contact inbox.');
        } else {
          setMessages(messagesJson.messages || []);
        }
      } catch {
        if (!cancelled) {
          setDataError('Network error loading dashboard records.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authState, loadDashboardPayload]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (loggingIn) return;
    setLoginError(null);
    setLoggingIn(true);

    try {
      const res = await fetch(getApiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string; email?: string }
        | null;

      if (res.status === 503) {
        setAuthState('unconfigured');
        return;
      }

      if (!res.ok || !data?.ok) {
        setLoginError(data?.error || 'Invalid credentials.');
        return;
      }

      if (data.email) setAdminEmail(data.email);
      setLoginPassword('');
      setAuthState('ready');
    } catch {
      setLoginError('Network error signing in.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch(getApiUrl('/api/admin/logout'), { method: 'POST', credentials: 'include' }).catch(() => {});
    setOverview(null);
    setMessages([]);
    setSelectedMessage(null);
    setAuthState('locked');
  };

  const handleUpdateStatus = async (id: string, nextStatus: 'new' | 'read' | 'replied') => {
    setUpdatingId(id);
    try {
      const res = await fetch(getApiUrl('/api/admin/messages'), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: ContactMessageRecord }
        | null;

      if (res.ok && data?.ok && data.message) {
        setMessages((prev) => prev.map((m) => (m.id === id ? data.message! : m)));
        if (selectedMessage?.id === id) setSelectedMessage(data.message);
        void fetchDashboardData();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRetryEmails = async (id: string) => {
    setRetryingId(id);
    try {
      const res = await fetch(getApiUrl('/api/admin/messages'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id, target: 'both' }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: ContactMessageRecord }
        | null;
      if (res.ok && data?.ok && data.message) {
        setMessages((prev) => prev.map((m) => (m.id === id ? data.message! : m)));
        if (selectedMessage?.id === id) setSelectedMessage(data.message);
      }
    } finally {
      setRetryingId(null);
    }
  };

  const applyDatePreset = (days: number | 'all') => {
    if (days === 'all') {
      setFromDate('');
      setToDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setFromDate(formatDateInput(start));
    setToDate(formatDateInput(end));
  };

  const activeVisitSeries = useMemo(() => {
    if (!overview) return [];
    if (visitGranularity === 'weekly') return overview.charts.weeklyVisits;
    if (visitGranularity === 'monthly') return overview.charts.monthlyVisits;
    return overview.charts.dailyVisits;
  }, [overview, visitGranularity]);

  if (authState === 'checking') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF2D5] p-6 text-[#493323]">
        <div className="rpg-panel max-w-md p-6 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-[#F47745]" />
          <p className="mt-2 font-editorial text-xl font-bold">Checking Admin Sanctuary...</p>
        </div>
      </main>
    );
  }

  if (authState === 'unconfigured') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF2D5] p-6 text-[#493323]">
        <div className="rpg-panel max-w-lg p-6">
          <div className="inline-flex items-center gap-1.5 border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[8px]">
            <Lock className="h-3.5 w-3.5" />
            <span>ADMIN CONFIGURATION REQUIRED</span>
          </div>
          <h1 className="mt-3 font-editorial text-2xl font-bold">
            Configure Server Credentials in Vercel
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#8B542F]">
            To keep your portfolio admin dashboard private, please add{' '}
            <code className="border border-[#493323]/30 bg-[#FFFDF7] px-1">ADMIN_PASSWORD</code> and{' '}
            <code className="border border-[#493323]/30 bg-[#FFFDF7] px-1">ADMIN_SESSION_SECRET</code>{' '}
            as server-side environment variables in Vercel and redeploy.
          </p>
          <Link
            to="/"
            className="pixel-btn mt-4 inline-flex bg-[#36A852] px-4 py-2 text-xs font-bold text-[#FFF2D5]"
          >
            Return to Village Trail
          </Link>
        </div>
      </main>
    );
  }

  if (authState === 'locked') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#FFF2D5] to-[#F7E3BA] p-4 text-[#493323]">
        <div className="rpg-panel w-full max-w-md p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 border-2 border-[#493323] bg-[#F4C542] px-2.5 py-1 font-pixel-label text-[8px] text-[#493323]">
              <Lock className="h-3.5 w-3.5" />
              <span>PRIVATE ADMIN GATE</span>
            </span>
            <span className="text-sm" aria-hidden="true">
              🌸
            </span>
          </div>

          <h1 className="mt-3 font-editorial text-2xl font-bold text-[#493323]">
            Dhyana&apos;s Portfolio Vault
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#8B542F]">
            Sign in with your administrator credentials to view visitor analytics and messages.
          </p>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-5 space-y-3">
            {loginError && (
              <div
                role="alert"
                className="flex items-start gap-2 border-2 border-[#493323] bg-[#E96B9A]/25 px-3 py-2 text-xs font-bold text-[#493323]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8204B]" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="mb-1 block font-pixel-label text-[7px]">
                ADMIN EMAIL
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full border-2 border-[#493323] bg-[#FFFDF7] px-3 py-2 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="mb-1 block font-pixel-label text-[7px]">
                ADMIN PASSWORD
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter private admin password"
                className="w-full border-2 border-[#493323] bg-[#FFFDF7] px-3 py-2 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] sm:text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="pixel-btn w-full bg-[#36A852] px-4 py-2.5 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C] disabled:opacity-60"
            >
              {loggingIn ? 'Unlocking Sanctuary...' : 'Unlock Admin Dashboard'}
            </button>
          </form>

          <div className="mt-5 border-t-2 border-[#493323]/15 pt-3 text-center">
            <Link to="/" className="text-xs font-semibold text-[#8B542F] hover:underline">
              ← Return to Portfolio Village
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const stats = overview?.overview;
  const deviceDist = overview?.charts.deviceDistribution ?? { desktop: 0, tablet: 0, mobile: 0 };
  const totalDevices = Math.max(1, deviceDist.desktop + deviceDist.tablet + deviceDist.mobile);

  return (
    <main className="min-h-screen bg-[#FFF2D5] px-3 py-4 text-[#493323] sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
        {/* Header Bar */}
        <header className="rpg-panel flex flex-wrap items-center justify-between gap-3 p-4 sm:gap-4 sm:p-5">
          <div>
            <div className="inline-flex items-center gap-1.5 border-2 border-[#493323] bg-[#F4C542] px-2.5 py-0.5 font-pixel-label text-[8px]">
              <span>✿ PRIVATE ADMIN SANCTUARY</span>
            </div>
            <h1 className="mt-2 font-editorial text-2xl font-bold text-[#493323] sm:text-3xl">
              Dhyana&apos;s Portfolio Analytics &amp; Inbox
            </h1>
            <p className="mt-0.5 text-xs text-[#8B542F]">
              Signed in as <strong>{adminEmail}</strong> · Anonymous session tracking (no raw IPs)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchDashboardData()}
              disabled={loadingData}
              className="pixel-btn bg-[#FFFDF7] px-3 py-2 text-xs font-bold text-[#493323] hover:bg-[#F4C542]/40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/"
              className="pixel-btn bg-[#36A852] px-3 py-2 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C]"
            >
              <span>View Village</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="pixel-btn bg-[#F47745] px-3 py-2 text-xs font-bold text-[#FFF2D5] hover:bg-[#D85A29]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {dataError && (
          <div className="border-3 border-[#493323] bg-[#E96B9A]/25 p-3 text-sm font-bold text-[#493323]">
            {dataError}
          </div>
        )}

        {/* Date Range Filter Bar */}
        <section className="rpg-panel flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-pixel-label text-[8px] text-[#8B542F]">
              <Calendar className="h-3.5 w-3.5" />
              DATE RANGE:
            </span>
            <button
              type="button"
              onClick={() => applyDatePreset('all')}
              className={`border-2 border-[#493323] px-2.5 py-1 text-xs font-bold cursor-pointer ${
                !fromDate && !toDate ? 'bg-[#F4C542]' : 'bg-[#FFFDF7]'
              }`}
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset(1)}
              className="border-2 border-[#493323] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold hover:bg-[#F4C542]/40 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset(7)}
              className="border-2 border-[#493323] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold hover:bg-[#F4C542]/40 cursor-pointer"
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => applyDatePreset(30)}
              className="border-2 border-[#493323] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold hover:bg-[#F4C542]/40 cursor-pointer"
            >
              Last 30 Days
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1 font-bold">
              <span>From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="border-2 border-[#493323] bg-[#FFFDF7] px-2 py-1"
              />
            </label>
            <label className="flex items-center gap-1 font-bold">
              <span>To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="border-2 border-[#493323] bg-[#FFFDF7] px-2 py-1"
              />
            </label>
          </div>
        </section>

        {/* 5 Overview Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
            <div className="flex items-center justify-between text-[#8B542F]">
              <span className="font-pixel-label text-[7px]">TOTAL VISITS</span>
              <Eye className="h-4 w-4 text-[#36A852]" />
            </div>
            <p className="mt-2 font-editorial text-3xl font-bold">{stats?.totalVisits ?? 0}</p>
          </div>

          <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
            <div className="flex items-center justify-between text-[#8B542F]">
              <span className="font-pixel-label text-[7px]">UNIQUE VISITORS</span>
              <Users className="h-4 w-4 text-[#55B9D5]" />
            </div>
            <p className="mt-2 font-editorial text-3xl font-bold">{stats?.uniqueVisitors ?? 0}</p>
          </div>

          <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
            <div className="flex items-center justify-between text-[#8B542F]">
              <span className="font-pixel-label text-[7px]">RESUME DOWNLOADS</span>
              <Download className="h-4 w-4 text-[#F47745]" />
            </div>
            <p className="mt-2 font-editorial text-3xl font-bold">
              {stats?.resumeDownloads ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8B542F]">
              Button clicks: {stats?.resumeDownloadClicks ?? 0}
            </p>
          </div>

          <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
            <div className="flex items-center justify-between text-[#8B542F]">
              <span className="font-pixel-label text-[7px]">CONTACT MESSAGES</span>
              <Mail className="h-4 w-4 text-[#9463C7]" />
            </div>
            <p className="mt-2 font-editorial text-3xl font-bold">
              {stats?.contactMessages ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] font-bold text-[#21833C]">
              {stats?.newMessages ?? 0} unread New
            </p>
          </div>

          <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
            <div className="flex items-center justify-between text-[#8B542F]">
              <span className="font-pixel-label text-[7px]">MOST VISITED SECTION</span>
              <Sparkles className="h-4 w-4 text-[#F4C542]" />
            </div>
            <p className="mt-2 font-editorial text-lg font-bold leading-snug">
              {stats?.mostVisitedSection
                ? SECTION_LABELS[stats.mostVisitedSection] || stats.mostVisitedSection
                : 'No section views yet'}
            </p>
          </div>
        </section>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`pixel-btn px-4 py-2 text-xs font-bold ${
              activeTab === 'inbox'
                ? 'bg-[#F4C542] text-[#493323]'
                : 'bg-[#FFFDF7] text-[#493323]'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            <span>Contact Inbox ({messages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`pixel-btn px-4 py-2 text-xs font-bold ${
              activeTab === 'analytics'
                ? 'bg-[#F4C542] text-[#493323]'
                : 'bg-[#FFFDF7] text-[#493323]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Traffic &amp; Section Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('resumes')}
            className={`pixel-btn px-4 py-2 text-xs font-bold ${
              activeTab === 'resumes'
                ? 'bg-[#F4C542] text-[#493323]'
                : 'bg-[#FFFDF7] text-[#493323]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Resume Downloads &amp; Recent Activity</span>
          </button>
        </div>

        {/* Tab 1: Contact Inbox */}
        {activeTab === 'inbox' && (
          <section className="rpg-panel space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-[#8B542F]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by visitor name or email..."
                  className="w-full border-2 border-[#493323] bg-[#FFFDF7] py-1.5 pr-3 pl-8 text-xs text-[#493323]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Filter className="mr-1 h-3.5 w-3.5 text-[#8B542F]" />
                {(['all', 'new', 'read', 'replied'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`border-2 border-[#493323] px-2.5 py-1 text-xs font-bold uppercase cursor-pointer ${
                      statusFilter === status
                        ? 'bg-[#36A852] text-[#FFF2D5]'
                        : 'bg-[#FFFDF7] text-[#493323]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {messages.length === 0 ? (
              <div className="border-2 border-dashed border-[#8B542F] bg-[#FFFDF7] p-8 text-center text-sm text-[#8B542F]">
                No contact messages match your current filters.
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`border-2 border-[#493323] px-2 py-0.5 font-pixel-label text-[7px] uppercase ${
                              msg.status === 'new'
                                ? 'bg-[#F4C542] text-[#493323]'
                                : msg.status === 'replied'
                                  ? 'bg-[#36A852] text-[#FFF2D5]'
                                  : 'bg-[#55B9D5]/30 text-[#493323]'
                            }`}
                          >
                            {msg.status}
                          </span>
                          <h3 className="font-editorial text-lg font-bold text-[#493323]">
                            {msg.name}
                          </h3>
                          <span className="text-xs font-semibold text-[#8B542F]">{msg.email}</span>
                        </div>

                        <p className="mt-1 text-sm font-bold text-[#493323]">
                          {msg.subject || '(No subject)'}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-[#493323]/85">
                          {msg.message}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <span className="text-[11px] font-semibold text-[#8B542F]">
                          {formatReadableDateTime(msg.created_at)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <EmailBadge label="Owner" status={msg.owner_email_status} />
                          <EmailBadge label="Visitor" status={msg.visitor_email_status} />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMessage(msg);
                              if (msg.status === 'new') {
                                void handleUpdateStatus(msg.id, 'read');
                              }
                            }}
                            className="pixel-btn bg-[#F4C542] px-2.5 py-1 text-[11px] font-bold text-[#493323]"
                          >
                            Open Full Message
                          </button>

                          {(msg.owner_email_status !== 'sent' ||
                            msg.visitor_email_status !== 'sent') && (
                            <button
                              type="button"
                              disabled={retryingId === msg.id}
                              onClick={() => void handleRetryEmails(msg.id)}
                              className="pixel-btn bg-[#F47745] px-2.5 py-1 text-[11px] font-bold text-[#FFF2D5]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>{retryingId === msg.id ? 'Retrying...' : 'Retry Email'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Analytics */}
        {activeTab === 'analytics' && (
          <section className="space-y-4">
            <div className="rpg-panel flex flex-wrap items-center justify-between gap-2 p-4">
              <span className="font-editorial text-lg font-bold">Visitor Traffic Trend</span>
              <div className="flex gap-1.5">
                {(['daily', 'weekly', 'monthly'] as const).map((gran) => (
                  <button
                    key={gran}
                    type="button"
                    onClick={() => setVisitGranularity(gran)}
                    className={`border-2 border-[#493323] px-3 py-1 text-xs font-bold capitalize cursor-pointer ${
                      visitGranularity === gran ? 'bg-[#F4C542]' : 'bg-[#FFFDF7]'
                    }`}
                  >
                    {gran}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <MiniBarChart
                title={`Visits Over Time (${visitGranularity})`}
                buckets={activeVisitSeries}
                accentColor="#36A852"
              />
              <MiniBarChart
                title="Resume Downloads Over Time"
                buckets={overview?.charts.resumeDownloadsOverTime ?? []}
                accentColor="#F47745"
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {/* Most Visited Sections */}
              <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
                <h3 className="font-editorial text-base font-bold">
                  Most Visited Portfolio Sections
                </h3>
                <div className="mt-3 space-y-2.5">
                  {(overview?.charts.sectionBreakdown ?? []).length === 0 ? (
                    <p className="text-xs text-[#8B542F]">No section visits recorded yet.</p>
                  ) : (
                    overview!.charts.sectionBreakdown.map((item) => {
                      const top = Math.max(1, overview!.charts.sectionBreakdown[0]?.views ?? 1);
                      return (
                        <div key={item.section} className="space-y-1 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>{SECTION_LABELS[item.section] || item.section}</span>
                            <span>{item.views} views</span>
                          </div>
                          <div className="h-3 overflow-hidden border border-[#493323] bg-[#FFF2D5]">
                            <div
                              className="h-full bg-[#9463C7]"
                              style={{ width: `${Math.round((item.views / top) * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Device Category Distribution */}
              <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
                <h3 className="font-editorial text-base font-bold">Device Category Distribution</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="border-2 border-[#493323] bg-[#FFF2D5] p-3 text-center">
                    <Laptop className="mx-auto h-5 w-5 text-[#36A852]" />
                    <p className="mt-1 font-editorial text-2xl font-bold">{deviceDist.desktop}</p>
                    <p className="text-xs font-bold text-[#8B542F]">
                      Desktop ({Math.round((deviceDist.desktop / totalDevices) * 100)}%)
                    </p>
                  </div>
                  <div className="border-2 border-[#493323] bg-[#FFF2D5] p-3 text-center">
                    <Smartphone className="mx-auto h-5 w-5 text-[#F47745]" />
                    <p className="mt-1 font-editorial text-2xl font-bold">{deviceDist.mobile}</p>
                    <p className="text-xs font-bold text-[#8B542F]">
                      Mobile ({Math.round((deviceDist.mobile / totalDevices) * 100)}%)
                    </p>
                  </div>
                  <div className="border-2 border-[#493323] bg-[#FFF2D5] p-3 text-center">
                    <Tablet className="mx-auto h-5 w-5 text-[#55B9D5]" />
                    <p className="mt-1 font-editorial text-2xl font-bold">{deviceDist.tablet}</p>
                    <p className="text-xs font-bold text-[#8B542F]">
                      Tablet ({Math.round((deviceDist.tablet / totalDevices) * 100)}%)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Tab 3: Resume Download History & Recent Visitor Activity */}
        {activeTab === 'resumes' && (
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
              <h3 className="font-editorial text-base font-bold">Resume Download History</h3>
              <div className="mt-3 max-h-96 overflow-x-auto overflow-y-auto">
                {(overview?.resumeDownloadHistory ?? []).length === 0 ? (
                  <p className="text-xs text-[#8B542F]">No resume downloads recorded yet.</p>
                ) : (
                  <table className="w-full min-w-[380px] text-left text-xs">
                    <thead>
                      <tr className="border-b-2 border-[#493323]/20 text-[10px] uppercase text-[#8B542F]">
                        <th className="py-1.5 pr-2 whitespace-nowrap">Time</th>
                        <th className="py-1.5 pr-2 whitespace-nowrap">Type</th>
                        <th className="py-1.5 pr-2 whitespace-nowrap">Version</th>
                        <th className="py-1.5 whitespace-nowrap">Device</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview!.resumeDownloadHistory.map((ev) => (
                        <tr key={ev.id} className="border-b border-[#493323]/10">
                          <td className="py-2 pr-2 whitespace-nowrap">{formatReadableDateTime(ev.created_at)}</td>
                          <td className="py-2 pr-2 font-bold whitespace-nowrap">
                            {ev.event_type === 'resume_download' ? 'Downloaded' : 'Button Click'}
                          </td>
                          <td className="py-2 pr-2 whitespace-nowrap">{ev.resume_version || '2026-v1'}</td>
                          <td className="py-2 capitalize whitespace-nowrap">{ev.device_type || 'desktop'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[4px_4px_0_#493323]">
              <h3 className="font-editorial text-base font-bold">Recent Visitor Activity</h3>
              <div className="mt-3 max-h-96 overflow-x-auto overflow-y-auto">
                {(overview?.recentActivity ?? []).length === 0 ? (
                  <p className="text-xs text-[#8B542F]">No visitor activity recorded yet.</p>
                ) : (
                  <table className="w-full min-w-[420px] text-left text-xs">
                    <thead>
                      <tr className="border-b-2 border-[#493323]/20 text-[10px] uppercase text-[#8B542F]">
                        <th className="py-1.5 pr-2 whitespace-nowrap">Time</th>
                        <th className="py-1.5 pr-2 whitespace-nowrap">Event</th>
                        <th className="py-1.5 pr-2 whitespace-nowrap">Section</th>
                        <th className="py-1.5 whitespace-nowrap">Source / Device</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview!.recentActivity.map((ev) => (
                        <tr key={ev.id} className="border-b border-[#493323]/10">
                          <td className="py-2 pr-2 whitespace-nowrap">{formatReadableDateTime(ev.created_at)}</td>
                          <td className="py-2 pr-2 font-bold whitespace-nowrap">{ev.event_type}</td>
                          <td className="py-2 pr-2">
                            {ev.page_section
                              ? SECTION_LABELS[ev.page_section] || ev.page_section
                              : '—'}
                          </td>
                          <td className="py-2 whitespace-nowrap">
                            {ev.referrer || 'direct'} · {ev.device_type || 'desktop'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Full Message Reader Modal */}
      {selectedMessage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#493323]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-msg-modal-title"
        >
          <div className="rpg-panel max-h-[88vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b-2 border-[#493323]/20 pb-3">
              <div>
                <p className="font-pixel-label text-[8px] text-[#8B542F]">
                  RECEIVED {formatReadableDateTime(selectedMessage.created_at)}
                </p>
                <h2 id="admin-msg-modal-title" className="mt-1 font-editorial text-2xl font-bold">
                  {selectedMessage.subject || 'Message from Portfolio Visitor'}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-[#8B542F]">
                  From: <strong className="text-[#493323]">{selectedMessage.name}</strong> (
                  <a href={`mailto:${selectedMessage.email}`} className="underline">
                    {selectedMessage.email}
                  </a>
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="flex h-8 w-8 items-center justify-center border-2 border-[#493323] bg-[#F47745] text-[#FFF2D5] cursor-pointer"
                aria-label="Close message"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 whitespace-pre-wrap border-2 border-[#493323] bg-[#FFFDF7] p-4 text-sm leading-relaxed text-[#493323]">
              {selectedMessage.message}
            </div>

            {/* Email delivery status & errors */}
            <div className="mt-4 space-y-2 border-2 border-[#493323]/40 bg-[#FFFDF7] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <EmailBadge label="Owner Email" status={selectedMessage.owner_email_status} />
                  <EmailBadge label="Visitor Ack" status={selectedMessage.visitor_email_status} />
                </div>
                {(selectedMessage.owner_email_status !== 'sent' ||
                  selectedMessage.visitor_email_status !== 'sent') && (
                  <button
                    type="button"
                    disabled={retryingId === selectedMessage.id}
                    onClick={() => void handleRetryEmails(selectedMessage.id)}
                    className="pixel-btn bg-[#F47745] px-3 py-1 text-xs font-bold text-[#FFF2D5]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>
                      {retryingId === selectedMessage.id
                        ? 'Retrying...'
                        : 'Retry Undelivered Email(s)'}
                    </span>
                  </button>
                )}
              </div>
              {selectedMessage.owner_email_error && (
                <p className="text-[#8E1B43]">
                  <strong>Owner Email Error:</strong> {selectedMessage.owner_email_error}
                </p>
              )}
              {selectedMessage.visitor_email_error && (
                <p className="text-[#8E1B43]">
                  <strong>Visitor Email Error:</strong> {selectedMessage.visitor_email_error}
                </p>
              )}
            </div>

            {/* Status Update Actions */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#493323]/20 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-label text-[8px] text-[#8B542F]">STATUS:</span>
                {(['new', 'read', 'replied'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingId === selectedMessage.id}
                    onClick={() => void handleUpdateStatus(selectedMessage.id, st)}
                    className={`border-2 border-[#493323] px-3 py-1 text-xs font-bold uppercase cursor-pointer ${
                      selectedMessage.status === st
                        ? 'bg-[#36A852] text-[#FFF2D5]'
                        : 'bg-[#FFFDF7] text-[#493323] hover:bg-[#F4C542]/40'
                    }`}
                  >
                    {selectedMessage.status === st && (
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                    )}
                    {st}
                  </button>
                ))}
              </div>

              <a
                href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                  `Re: ${selectedMessage.subject || 'Your message on Dhyana Portfolio'}`
                )}`}
                onClick={() => void handleUpdateStatus(selectedMessage.id, 'replied')}
                className="pixel-btn bg-[#F4C542] px-3 py-1.5 text-xs font-bold text-[#493323]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Reply via Email</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
