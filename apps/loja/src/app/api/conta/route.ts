import { db, contas } from '@eder/db';
import { and, eq } from 'drizzle-orm';
import { clienteAtual } from '@/lib/cliente';

// Diz se a parcela já foi paga (só para o próprio cliente logado).
export async function GET(req: Request) {
  const c = await clienteAtual(); const id = Number(new URL(req.url).searchParams.get('p'));
  if (!c || !Number.isInteger(id)) return Response.json({ pago: false }, { status: 401 });
  const [x] = await db.select({ pago: contas.pagoEm }).from(contas).where(and(eq(contas.id, id), eq(contas.clienteId, c.id)));
  return Response.json({ pago: !!x?.pago }, { headers: { 'Cache-Control': 'no-store' } });
}
