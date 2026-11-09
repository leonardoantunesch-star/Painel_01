import 'server-only';
import { db, pedidos, usuarios, comissoes } from '@eder/db';
import { and, eq, sql } from 'drizzle-orm';

// Comissão = vendas do mês (pedidos não cancelados com aquele vendedor, pela data da venda) × percentual da pessoa.
export async function comissoesDoMes(mes: string) {
  const [us, vs, pagas] = await Promise.all([
    db.select().from(usuarios),
    db.select({ id: pedidos.vendedorId, total: sql<number>`sum(${pedidos.total})::int`, n: sql<number>`count(*)::int` }).from(pedidos)
      .where(and(sql`${pedidos.vendedorId} is not null`, sql`${pedidos.status} <> 'cancelado'`, sql`to_char(${pedidos.criadoEm} at time zone 'America/Sao_Paulo', 'YYYY-MM') = ${mes}`)).groupBy(pedidos.vendedorId),
    db.select().from(comissoes).where(eq(comissoes.mes, mes)),
  ]);
  return us.filter((u) => u.comissao > 0 || vs.some((v) => v.id === u.id)).map((u) => {
    const v = vs.find((x) => x.id === u.id); const pago = pagas.find((x) => x.usuarioId === u.id);
    const vendas = v?.total ?? 0;
    return { id: u.id, nome: u.nome, pct: u.comissao / 10, vendas, pedidos: v?.n ?? 0, valor: pago ? pago.valor : Math.round((vendas * u.comissao) / 1000), pago: pago ? pago.pagoEm : null };
  }).sort((a, b) => b.vendas - a.vendas);
}
