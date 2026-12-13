import { createHash, createHmac } from 'node:crypto';
import { resolve4, resolveMx } from 'node:dns/promises';
import type { SupabaseClient } from '@supabase/supabase-js';

export type DeviceType = 'desktop' | 'tablet' | 'mobile';

const memoryRateMap = new Map<string, { count: number; windowStart: number }>();

function getSigningSalt(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SECRET_KEY ||
    'local-portfolio-dev-salt'
  );
}

/**
 * Generates an anonymized salted SHA-256 bucket key from request headers.
 * Never persists raw visitor IP addresses.
 */
export function getAnonymizedClientKey(request: Request, scope: string): string {
  const forwardedFor = request.headers.get('x-forwarded-for') ?? '';
  const ip = forwardedFor.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const ua = request.headers.get('user-agent') ?? '';
  return createHmac('sha256', getSigningSalt())
    .update(`${scope}:${ip}:${ua.slice(0, 80)}`)
    .digest('hex');
}

export function computeDedupeHash(email: string, message: string): string {
  return createHash('sha256')
    .update(`${email.trim().toLowerCase()}::${message.trim()}`)
    .digest('hex');
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  const parts = trimmed.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (
    !local ||
    !domain ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    domain.startsWith('.') ||
    domain.endsWith('.') ||
    domain.includes('..')
  ) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(trimmed);
}

/**
 * Verifies that an email domain resolves via DNS MX (or A record fallback) so
 * non-existent or misspelled domains (e.g. @gmial.con) are caught before saving/sending.
 */
export async function verifyEmailDomainDeliverable(
  email: string
): Promise<{ valid: boolean; reason?: string }> {
  if (!isValidEmail(email)) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }
  const domain = email.trim().split('@')[1].toLowerCase();

  const withTimeout = <T>(p: Promise<T>, ms = 1500): Promise<T> =>
    Promise.race([
      p,
      new Promise<T>((_, reject) => {
        setTimeout(() => reject(new Error('DNS_TIMEOUT')), ms);
      }),
    ]);

  try {
    const mxRecords = await withTimeout(resolveMx(domain));
    const hasValidMx = mxRecords.some(
      (r) => typeof r.exchange === 'string' && r.exchange.trim().length > 0 && r.exchange.trim() !== '.'
    );
    if (hasValidMx) {
      return { valid: true };
    }
    return {
      valid: false,
      reason: 'That email domain does not accept incoming email. Please check for typos.',
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code || '';
    if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'ENOTIMP') {
      try {
        const aRecords = await withTimeout(resolve4(domain));
        if (aRecords.length > 0) return { valid: true };
      } catch (aErr) {
        const aCode = (aErr as NodeJS.ErrnoException)?.code || '';
        if (aCode === 'ENOTFOUND' || aCode === 'ENODATA') {
          return {
            valid: false,
            reason: 'Email domain could not be verified. Please double-check your email address.',
          };
        }
      }
      return {
        valid: false,
        reason: 'Email domain could not be verified. Please double-check your email address.',
      };
    }
    // Fail open only on transient DNS timeouts/network errors
    return { valid: true };
  }
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      cleaned += value[i];
    }
  }
  return cleaned.trim().slice(0, maxLength);
}

export function normalizeDeviceType(explicit?: unknown, userAgent?: string | null): DeviceType {
  if (explicit === 'desktop' || explicit === 'tablet' || explicit === 'mobile') {
    return explicit;
  }
  const ua = (userAgent || '').toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android.*mobile|blackberry|opera mini|iemobile/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function sanitizeReferrerHost(rawReferrer?: unknown, requestOrigin?: string): string {
  if (typeof rawReferrer !== 'string') return 'direct';
  const trimmed = rawReferrer.trim();
  if (!trimmed) return 'direct';

  try {
    const refUrl = new URL(trimmed);
    if (requestOrigin) {
      try {
        const originUrl = new URL(requestOrigin);
        if (refUrl.hostname === originUrl.hostname) return 'direct';
      } catch {
        // Ignore invalid origin
      }
    }
    return refUrl.hostname.replace(/^www\./, '').slice(0, 120) || 'direct';
  } catch {
    return trimmed.slice(0, 120);
  }
}

export function sanitizeSessionId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Checks a sliding-window rate limit using both warm-instance memory and
 * Supabase `api_rate_limits` table when available.
 */
export async function checkRateLimit(
  supabase: SupabaseClient | null,
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const now = Date.now();
  const mem = memoryRateMap.get(bucketKey);

  if (mem && now - mem.windowStart < windowMs) {
    if (mem.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - mem.windowStart)) / 1000));
      return { allowed: false, retryAfterSec };
    }
    mem.count += 1;
  } else {
    memoryRateMap.set(bucketKey, { count: 1, windowStart: now });
  }

  if (!supabase) {
    return { allowed: true, retryAfterSec: 0 };
  }

  try {
    const { data, error } = await supabase
      .from('api_rate_limits')
      .select('request_count, window_started_at')
      .eq('bucket_key', bucketKey)
      .maybeSingle();

    if (error) {
      // Table might not exist yet or transient error; fall back cleanly to memory check
      return { allowed: true, retryAfterSec: 0 };
    }

    if (!data) {
      await supabase.from('api_rate_limits').upsert({
        bucket_key: bucketKey,
        request_count: 1,
        window_started_at: new Date(now).toISOString(),
      });
      return { allowed: true, retryAfterSec: 0 };
    }

    const windowStartMs = new Date(data.window_started_at as string).getTime();
    if (now - windowStartMs >= windowMs) {
      await supabase
        .from('api_rate_limits')
        .update({
          request_count: 1,
          window_started_at: new Date(now).toISOString(),
        })
        .eq('bucket_key', bucketKey);
      return { allowed: true, retryAfterSec: 0 };
    }

    const currentCount = Number(data.request_count || 0);
    if (currentCount >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - windowStartMs)) / 1000));
      return { allowed: false, retryAfterSec };
    }

    await supabase
      .from('api_rate_limits')
      .update({ request_count: currentCount + 1 })
      .eq('bucket_key', bucketKey);

    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return { allowed: true, retryAfterSec: 0 };
  }
}
