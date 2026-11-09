import { db, pedidos, mensagens } from '@eder/db';
import { and, eq, gt, sql } from 'drizzle-orm';
import { usuarioAtual } from '@/lib/auth';
import { fila } from '@/lib/dados';

// Usado pelo programa de desktop para avisar de pedidos novos e mensagens urgentes desde a última consulta.
export async function GET(req: Request) {
  const u = await usuarioAtual(); if (!u) return Response.json({ erro: 'sessão' }, { status: 401 });
  const t = Number(new URL(req.url).searchParams.get('desde')); const desde = new Date(Number.isFinite(t) && t > 0 ? t : Date.now() - 60e3);
  const avisos: { titulo: string; texto: string }[] = [];
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(pedidos).where(and(eq(pedidos.canal, 'loja'), gt(pedidos.criadoEm, desde)));
  if (n) avisos.push({ titulo: n === 1 ? 'Pedido novo na loja' : `${n} pedidos novos na loja`, texto: 'Abra Pedidos para confirmar.' });
  if (u.papel !== 'financeiro') {
    const novas = await db.select({ id: mensagens.id }).from(mensagens).where(gt(mensagens.recebidaEm, desde));
    if (novas.length) { const f = (await fila(20)).filter((x) => novas.some((m) => m.id === x.m.id) && x.u.score >= 50); for (const x of f.slice(0, 3)) avisos.push({ titulo: `Mensagem urgente de ${x.m.autorNome}`, texto: x.u.motivo }); }
  }
  return Response.json({ agora: Date.now(), avisos }, { headers: { 'Cache-Control': 'no-store' } });
}
