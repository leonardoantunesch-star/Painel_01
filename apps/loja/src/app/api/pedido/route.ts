import { db, pedidos } from '@eder/db';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';

const Entrada = z.object({ codigo: z.string().regex(/^EM\d{6}$/), chave: z.string().uuid() });
const headers = { 'Cache-Control': 'private, no-store' };

export async function POST(req: Request) {
  const entrada = Entrada.safeParse(await req.json().catch(() => null));
  if (!entrada.success) return Response.json({ pago: false }, { status: 400, headers });
  const { codigo, chave } = entrada.data;
  try {
    const [pedido] = await db.select({ status: pedidos.status }).from(pedidos)
      .where(and(eq(pedidos.codigo, codigo), sql`${pedidos.checkout}->>'chave' = ${chave}`)).limit(1);
    return Response.json({ pago: !!pedido && ['pago', 'enviado', 'entregue'].includes(pedido.status) }, { headers });
  } catch {
    return Response.json({ pago: false }, { status: 503, headers });
  }
}
