import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'dhyana_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface AdminTokenPayload {
  email: string;
  iat: number;
  exp: number;
}

function getAuthConfig() {
  const adminEmail = (
    process.env.ADMIN_EMAIL ||
    process.env.OWNER_EMAIL ||
    'dhyanadave312@gmail.com'
  )
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const sessionSecret = process.env.ADMIN_SESSION_SECRET || '';

  return { adminEmail, adminPassword, sessionSecret };
}

export function isAdminAuthConfigured(): boolean {
  const { adminPassword, sessionSecret } = getAuthConfig();
  return adminPassword.length >= 6 && sessionSecret.length >= 16;
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const { adminEmail, adminPassword, sessionSecret } = getAuthConfig();
  if (!adminPassword || !sessionSecret) return false;
  return safeEqualText(email.trim().toLowerCase(), adminEmail) && safeEqualText(password, adminPassword);
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createAdminToken(email: string): string {
  const { sessionSecret } = getAuthConfig();
  if (!sessionSecret) {
    throw new Error('ADMIN_SESSION_SECRET is not configured.');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AdminTokenPayload = {
    email: email.trim().toLowerCase(),
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encoded, sessionSecret);
  return `${encoded}.${signature}`;
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  const { sessionSecret, adminEmail } = getAuthConfig();
  if (!sessionSecret || !token) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  if (!encoded || !signature) return null;

  const expectedSig = signPayload(encoded, sessionSecret);
  if (!safeEqualText(signature, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminTokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed.email || typeof parsed.exp !== 'number' || parsed.exp <= nowSec) {
      return null;
    }
    if (!safeEqualText(parsed.email.toLowerCase(), adminEmail)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

export function requireAdminSession(request: Request): AdminTokenPayload | null {
  const cookies = parseCookieHeader(request.headers.get('cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  return verifyAdminToken(token);
}

export function buildAdminSetCookieHeader(token: string, request: Request): string {
  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https';
  const secureFlag = isHttps ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export function buildAdminClearCookieHeader(request: Request): string {
  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https';
  const secureFlag = isHttps ? '; Secure' : '';
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureFlag}`;
}
