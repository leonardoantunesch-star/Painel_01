import { cookies } from 'next/headers';
export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin) return new Response(null, { status: 403 });
  (await cookies()).delete('eder_entrada_v2');
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
