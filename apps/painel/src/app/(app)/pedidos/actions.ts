'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, pedidos, lancamentos, contas, produtos, hoje, addDias } from '@eder/db';
import { eq, sql } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const Mudar = z.object({ id: z.coerce.number().int().positive(), acao: z.enum(['pago', 'crediario', 'enviado', 'entregue', 'cancelado']), parcelas: z.coerce.number().int().min(1).max(6).optional() });

// Confirmar pagamento lança no caixa; crediário cria as parcelas em "a receber"; cancelar devolve o estoque.
export async function mudarPedido(fd: FormData) {
  const u = await exigir('pedidos');
  const p = Mudar.safeParse(Object.fromEntries(fd)); if (!p.success) return;
  const { id, acao } = p.data;
  if ((acao === 'pago' || acao === 'crediario') && u.papel === 'atendimento') return;
  await db.transaction(async (tx) => {
    const [ped] = await tx.select().from(pedidos).where(eq(pedidos.id, id)); if (!ped || ped.status === 'cancelado') return;
    if (acao === 'pago' && ped.status === 'aguardando') {
      await tx.update(pedidos).set({ status: 'pago', pagoEm: new Date() }).where(eq(pedidos.id, id));
      await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: 'Vendas', descricao: `Pedido ${ped.codigo}`, valor: ped.total, data: hoje(), pedidoId: id, criadoPor: u.id });
    } else if (acao === 'crediario' && ped.status === 'aguardando' && ped.clienteId) {
      const n = p.data.parcelas ?? 3; const parc = Math.floor(ped.total / n); const resto = ped.total - parc * n;
      await tx.update(pedidos).set({ status: 'pago', pagamento: 'crediario' }).where(eq(pedidos.id, id));
      await tx.insert(contas).values(Array.from({ length: n }, (_, i) => ({ tipo: 'receber' as const, clienteId: ped.clienteId, descricao: `Crediário ${ped.codigo} · parcela ${i + 1}/${n}`, categoria: 'Crediário', valor: parc + (i === 0 ? resto : 0), vencimento: addDias(hoje(), 30 * (i + 1)), pedidoId: id })));
    } else if (acao === 'enviado' && ped.status === 'pago') {
      await tx.update(pedidos).set({ status: 'enviado' }).where(eq(pedidos.id, id));
    } else if (acao === 'entregue' && (ped.status === 'pago' || ped.status === 'enviado')) {
      await tx.update(pedidos).set({ status: 'entregue', entregueEm: hoje() }).where(eq(pedidos.id, id));
    } else if (acao === 'cancelado' && ped.status === 'aguardando') {
      await tx.update(pedidos).set({ status: 'cancelado' }).where(eq(pedidos.id, id));
      for (const it of ped.itens) await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb(coalesce((${produtos.estoque}->>${it.tamanho})::int, 0) + ${it.qtd}))` }).where(eq(produtos.id, it.produtoId));
    }
  });
  revalidatePath('/pedidos'); revalidatePath('/caixa'); revalidatePath('/');
}
