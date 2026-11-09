import { db, pedidos } from '@eder/db';
import { eq } from 'drizzle-orm';

// Só diz se o pedido já foi pago (para a tela do Pix atualizar sozinha). Não devolve nenhum dado pessoal.
export async function GET(req: Request) {
  const c = new URL(req.url).searchParams.get('c') ?? '';
  if (!/^EM\d{6}$/.test(c)) return Response.json({ pago: false });
  const [p] = await db.select({ status: pedidos.status }).from(pedidos).where(eq(pedidos.codigo, c));
  return Response.json({ pago: !!p && p.status !== 'aguardando' && p.status !== 'cancelado' }, { headers: { 'Cache-Control': 'no-store' } });
}
