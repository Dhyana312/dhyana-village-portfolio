import { getApiUrl } from '../services/portfolioApi';

export type AnalyticsDeviceType = 'desktop' | 'tablet' | 'mobile';

export const RESUME_VERSION = '2026-v1';
export const RESUME_FILENAME = 'Dhyana_Dave_Resume.pdf';

const SESSION_STORAGE_KEY = 'dhyana_village_anon_sid';
const VISIT_LOGGED_KEY = 'dhyana_village_visit_logged';
const viewedSectionsInSession = new Set<string>();

export function getAnonymousSessionId(): string {
  if (typeof window === 'undefined') return 'ssr-session';

  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,128}$/.test(existing)) {
      return existing;
    }

    const generated =
      typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

    window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getDeviceCategory(): AnalyticsDeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  const ua = (navigator.userAgent || '').toLowerCase();

  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android.*mobile/i.test(ua) || width < 768) {
    return 'mobile';
  }
  if (width >= 768 && width <= 1024 && 'ontouchstart' in window) {
    return 'tablet';
  }
  return 'desktop';
}

export function getSanitizedReferrer(): string {
  if (typeof document === 'undefined' || typeof window === 'undefined') return 'direct';
  const raw = document.referrer;
  if (!raw) return 'direct';
  try {
    const url = new URL(raw);
    if (url.hostname === window.location.hostname) return 'direct';
    return url.hostname.replace(/^www\./, '').slice(0, 120) || 'direct';
  } catch {
    return 'direct';
  }
}

function postAnalyticsEvent(payload: {
  sessionId: string;
  eventType: 'portfolio_visit' | 'section_view' | 'resume_download_click' | 'resume_download';
  pageSection?: string;
  resumeVersion?: string;
}): void {
  if (typeof window === 'undefined') return;

  const body = JSON.stringify({
    ...payload,
    deviceType: getDeviceCategory(),
    referrer: getSanitizedReferrer(),
  });

  const endpoint = getApiUrl('/api/analytics');

  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([body], { type: 'application/json' });
    const queued = navigator.sendBeacon(endpoint, blob);
    if (queued) return;
  }

  void fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Non-blocking analytics failure
  });
}

export function trackPortfolioVisit(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.sessionStorage.getItem(VISIT_LOGGED_KEY) === '1') {
      return;
    }
    window.sessionStorage.setItem(VISIT_LOGGED_KEY, '1');
  } catch {
    // Proceed even if sessionStorage is restricted
  }

  postAnalyticsEvent({
    sessionId: getAnonymousSessionId(),
    eventType: 'portfolio_visit',
    pageSection: 'entrance',
  });
}

export function trackSectionView(sectionId: string): void {
  if (!sectionId || viewedSectionsInSession.has(sectionId)) return;
  viewedSectionsInSession.add(sectionId);

  postAnalyticsEvent({
    sessionId: getAnonymousSessionId(),
    eventType: 'section_view',
    pageSection: sectionId,
  });
}

function triggerAnchorDownload(href: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

/**
 * Tracks resume download button click, requests the tracked /api/resume endpoint
 * (which logs resume_download upon verified PDF delivery), and falls back cleanly
 * to the static PDF asset if running locally without serverless API routes.
 */
export async function downloadResumeWithTracking(
  source: string,
  versionTag?: string
): Promise<void> {
  const sessionId = getAnonymousSessionId();
  const device = getDeviceCategory();
  const activeVersion = versionTag || RESUME_VERSION;

  postAnalyticsEvent({
    sessionId,
    eventType: 'resume_download_click',
    pageSection: source,
    resumeVersion: activeVersion,
  });

  const apiUrl = getApiUrl(
    `/api/resume?sid=${encodeURIComponent(sessionId)}&version=${encodeURIComponent(
      activeVersion
    )}&device=${encodeURIComponent(device)}&source=${encodeURIComponent(source)}&t=${Date.now()}`
  );

  try {
    const res = await fetch(apiUrl, { method: 'GET', cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';

    if (res.ok && contentType.includes('application/pdf')) {
      const pdfBlob = await res.blob();
      if (pdfBlob.size > 0) {
        const objectUrl = URL.createObjectURL(pdfBlob);
        triggerAnchorDownload(objectUrl, RESUME_FILENAME);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
        return;
      }
    }
  } catch {
    // Fall back to direct static asset below
  }

  triggerAnchorDownload(`/resume/${RESUME_FILENAME}`, RESUME_FILENAME);
}
