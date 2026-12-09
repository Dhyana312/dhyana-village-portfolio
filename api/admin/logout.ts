import { buildAdminClearCookieHeader } from '../_lib/auth.ts';

export async function POST(request: Request): Promise<Response> {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildAdminClearCookieHeader(request),
      'Cache-Control': 'no-store',
    },
  });
}
