import { timingSafeEqual } from 'node:crypto';

export function internalRead(
  serviceKey: string | undefined,
  handler: (request: Request) => Promise<Response>,
) {
  const encoder = new TextEncoder();
  const expected = encoder.encode(`Bearer ${serviceKey ?? ''}`);

  return async (request: Request) => {
    if (request.method !== 'GET') {
      return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: { Allow: 'GET' } });
    }
    if (!serviceKey) return Response.json({ error: 'Service unavailable.' }, { status: 503 });

    const received = encoder.encode(request.headers.get('Authorization') ?? '');
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return Response.json({ error: 'Server authorization required.' }, { status: 401 });
    }

    try {
      return await handler(request);
    } catch {
      return Response.json({ error: 'Directory temporarily unavailable.' }, { status: 503 });
    }
  };
}
