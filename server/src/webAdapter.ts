import type { Request as ExpressRequest, Response as ExpressResponse } from 'express';

/**
 * Adapts an Express Request into a standard Fetch Request and streams back
 * a standard Fetch Response without duplicating handler business logic.
 */
export function expressToFetchRequest(req: ExpressRequest, overridePath?: string): Request {
  const protocol = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = req.get('host') || 'localhost:4000';
  const originalPath = overridePath ?? req.originalUrl;
  const fullUrl = new URL(originalPath, `${protocol}://${host}`).toString();

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      headers.set(key, value.join(', '));
    } else if (typeof value === 'string') {
      headers.set(key, value);
    }
  }

  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  let body: string | undefined;

  if (hasBody && req.body !== undefined) {
    if (typeof req.body === 'string') {
      body = req.body;
    } else {
      body = JSON.stringify(req.body);
      if (!headers.has('content-type')) {
        headers.set('content-type', 'application/json');
      }
    }
  }

  return new Request(fullUrl, {
    method,
    headers,
    body,
  });
}

export async function sendFetchResponse(
  res: ExpressResponse,
  fetchRes: Response
): Promise<void> {
  res.status(fetchRes.status);
  fetchRes.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const arrayBuffer = await fetchRes.arrayBuffer();
  res.send(Buffer.from(arrayBuffer));
}
