import 'server-only';
import { db, pedidos, produtos, usuarios, metas, curvaABC, hoje, addDias } from '@eder/db';
import { and, eq, sql } from 'drizzle-orm';

// Vendas por produto no período, abrindo os itens de cada pedido (pedidos não cancelados).
export async function vendasPorProduto(dias: number) {
  const desde = addDias(hoje(), -dias);
  const r = await db.execute<{ produto_id: number; receita: number; qtd: number; ultima: string | null }>(sql`
    select (i->>'produtoId')::int as produto_id, sum((i->>'preco')::int * (i->>'qtd')::int)::int as receita, sum((i->>'qtd')::int)::int as qtd,
      to_char(max(${pedidos.criadoEm} at time zone 'America/Sao_Paulo'), 'YYYY-MM-DD') as ultima
    from ${pedidos}, jsonb_array_elements(${pedidos.itens}) i
    where ${pedidos.status} <> 'cancelado' and (${pedidos.criadoEm} at time zone 'America/Sao_Paulo')::date > ${desde}::date
    group by 1`);
  return [...r].map((x) => ({ produtoId: Number(x.produto_id), receita: Number(x.receita), qtd: Number(x.qtd), ultima: x.ultima }));
}

// Última venda de cada produto em todo o histórico (para saber há quanto tempo está parado).
async function ultimasVendas() {
  const r = await db.execute<{ produto_id: number; ultima: string }>(sql`
    select (i->>'produtoId')::int as produto_id, to_char(max(${pedidos.criadoEm} at time zone 'America/Sao_Paulo'), 'YYYY-MM-DD') as ultima
    from ${pedidos}, jsonb_array_elements(${pedidos.itens}) i where ${pedidos.status} <> 'cancelado' group by 1`);
  return new Map([...r].map((x) => [Number(x.produto_id), x.ultima]));
}

export async function abc(dias = 90) {
  const [ps, vs, ult] = await Promise.all([db.select().from(produtos), vendasPorProduto(dias), ultimasVendas()]);
  const comUltima = vs.map((v) => ({ ...v, ultima: ult.get(v.produtoId) ?? v.ultima }));
  // Produtos sem venda no período ainda podem ter venda antiga: entra para calcular "parado".
  for (const [id, u] of ult) if (!comUltima.some((v) => v.produtoId === id)) comUltima.push({ produtoId: id, receita: 0, qtd: 0, ultima: u });
  return curvaABC(ps, comUltima, dias, hoje());
}

// Vendido no mês por vendedor e pela loja inteira, junto com as metas definidas.
export async function metasDoMes(mes: string) {
  const [us, vs, ms] = await Promise.all([
    db.select({ id: usuarios.id, nome: usuarios.nome, ativo: usuarios.ativo }).from(usuarios),
    db.select({ id: pedidos.vendedorId, total: sql<number>`sum(${pedidos.total})::int` }).from(pedidos)
      .where(and(sql`${pedidos.status} <> 'cancelado'`, sql`to_char(${pedidos.criadoEm} at time zone 'America/Sao_Paulo', 'YYYY-MM') = ${mes}`)).groupBy(pedidos.vendedorId),
    db.select().from(metas).where(eq(metas.mes, mes)),
  ]);
  const loja = vs.reduce((s, v) => s + (v.total ?? 0), 0);
  const pessoas = us.filter((u) => u.ativo || vs.some((v) => v.id === u.id)).map((u) => ({ id: u.id, nome: u.nome, vendido: vs.find((v) => v.id === u.id)?.total ?? 0, meta: ms.find((m) => m.usuarioId === u.id)?.valor ?? 0 }));
  return { loja: { vendido: loja, meta: ms.find((m) => m.usuarioId === 0)?.valor ?? 0, semVendedor: vs.find((v) => v.id == null)?.total ?? 0 }, pessoas: pessoas.sort((a, b) => b.vendido - a.vendido) };
}
