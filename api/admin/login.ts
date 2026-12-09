import { metric } from '@vercel/functions';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildAdminSetCookieHeader,
  createAdminToken,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from '../_lib/auth.ts';
import {
  checkRateLimit,
  getAnonymizedClientKey,
  sanitizeText,
} from '../_lib/security.ts';
import { getServerSupabaseClient, isSupabaseServerConfigured } from '../_lib/supabaseServer.ts';

export interface AdminLoginDeps {
  getSupabase?: () => SupabaseClient | null;
  skipRateLimit?: boolean;
}

export async function handleAdminLoginPost(
  request: Request,
  deps: AdminLoginDeps = {}
): Promise<Response> {
  try {
    if (!isAdminAuthConfigured()) {
      return Response.json(
        {
          ok: false,
          error:
            'Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in environment variables.',
        },
        { status: 503 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return Response.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const email = sanitizeText(body.email, 254);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return Response.json(
        { ok: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const supabase = deps.getSupabase
      ? deps.getSupabase()
      : isSupabaseServerConfigured()
        ? getServerSupabaseClient()
        : null;

    if (!deps.skipRateLimit) {
      const bucket = getAnonymizedClientKey(request, 'admin_login');
      const rate = await checkRateLimit(supabase, bucket, 8, 15 * 60 * 1000);
      if (!rate.allowed) {
        metric('portfolio.admin.login', 1, { outcome: 'rate_limited' });
        return Response.json(
          {
            ok: false,
            error: `Too many login attempts. Try again in ${rate.retryAfterSec} seconds.`,
          },
          { status: 429 }
        );
      }
    }

    if (!verifyAdminCredentials(email, password)) {
      metric('portfolio.admin.login', 1, { outcome: 'invalid_credentials' });
      return Response.json(
        { ok: false, error: 'Invalid administrator credentials.' },
        { status: 401 }
      );
    }

    const token = createAdminToken(email);
    metric('portfolio.admin.login', 1, { outcome: 'success' });

    return new Response(
      JSON.stringify({ ok: true, email: email.trim().toLowerCase() }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': buildAdminSetCookieHeader(token, request),
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('Admin login error:', err);
    return Response.json({ ok: false, error: 'Authentication failed.' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  return handleAdminLoginPost(request);
}
