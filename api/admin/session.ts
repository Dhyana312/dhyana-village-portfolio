import { isAdminAuthConfigured, requireAdminSession } from '../_lib/auth.ts';

export async function handleAdminSessionGet(request: Request): Promise<Response> {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      {
        authenticated: false,
        configured: false,
        error: 'Admin credentials are not configured on the server yet.',
      },
      { status: 503 }
    );
  }

  const session = requireAdminSession(request);
  if (!session) {
    return Response.json(
      { authenticated: false, configured: true },
      { status: 401 }
    );
  }

  return Response.json(
    {
      authenticated: true,
      configured: true,
      email: session.email,
    },
    { status: 200 }
  );
}

export async function GET(request: Request): Promise<Response> {
  return handleAdminSessionGet(request);
}
