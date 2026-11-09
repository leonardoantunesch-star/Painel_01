import 'server-only';
import { db, pedidos, produtos, type ItemPedido } from '@eder/db';
import { and, eq, lt, sql } from 'drizzle-orm';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Devolve ao estoque as peças de um pedido cancelado.
export async function devolverEstoque(tx: Tx, itens: ItemPedido[]) {
  for (const it of itens) await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb(coalesce((${produtos.estoque}->>${it.tamanho})::int, 0) + ${it.qtd}))` }).where(eq(produtos.id, it.produtoId));
}

// Pedido da loja sem pagamento por 48 horas é cancelado e as peças voltam ao estoque.
// Sem isso, pedidos abandonados (ou feitos de má-fé) prendem o estoque para sempre.
// O Pix do site vence em 30 minutos, então nenhum pagamento chega depois disso.
export async function cancelarPedidosVencidos(horas = 48) {
  const limite = new Date(Date.now() - horas * 3600e3);
  const vencidos = await db.select({ id: pedidos.id }).from(pedidos).where(and(eq(pedidos.canal, 'loja'), eq(pedidos.status, 'aguardando'), lt(pedidos.criadoEm, limite)));
  let n = 0;
  for (const { id } of vencidos) {
    await db.transaction(async (tx) => {
      // Só cancela se continua aguardando: o dono pode ter confirmado o pagamento no meio do caminho.
      const [p] = await tx.update(pedidos).set({ status: 'cancelado' }).where(and(eq(pedidos.id, id), eq(pedidos.status, 'aguardando'))).returning({ itens: pedidos.itens });
      if (p) { await devolverEstoque(tx, p.itens); n++; }
    });
  }
  return n;
}
