import type { APIRoute } from 'astro';

interface RoomState {
  milestoneIndex: number;
  lastGate: string;
  updatedAt: number;
  seq: number;
}

const rooms = new Map<string, RoomState>();

export const GET: APIRoute = async ({ params, request }) => {
  if (params.action !== 'state') {
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  }
  const url = new URL(request.url);
  const room = (url.searchParams.get('room') || 'ICHIGO').toUpperCase();
  const state = rooms.get(room) ?? { milestoneIndex: 0, lastGate: 'QR-01', updatedAt: Date.now(), seq: 0 };

  return new Response(JSON.stringify({ room, ...state }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const POST: APIRoute = async ({ params, request }) => {
  if (params.action !== 'advance') {
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  }
  const url = new URL(request.url);
  const room = (url.searchParams.get('room') || 'ICHIGO').toUpperCase();

  try {
    const payload = (await request.json().catch(() => ({}))) as {
      milestoneIndex?: number;
      gate?: string;
    };
    const prev = rooms.get(room) ?? { milestoneIndex: 0, lastGate: 'QR-01', updatedAt: Date.now(), seq: 0 };
    const nextIndex =
      typeof payload.milestoneIndex === 'number'
        ? Math.max(0, Math.min(5, payload.milestoneIndex))
        : (prev.milestoneIndex + 1) % 6;

    const nextState: RoomState = {
      milestoneIndex: nextIndex,
      lastGate: typeof payload.gate === 'string' ? payload.gate : prev.lastGate,
      updatedAt: Date.now(),
      seq: prev.seq + 1,
    };
    rooms.set(room, nextState);

    return new Response(JSON.stringify({ ok: true, room, ...nextState }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON' }), { status: 400 });
  }
};
