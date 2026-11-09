'use server';
import { z } from 'zod';
import { randomInt } from 'crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db, produtos, pedidos, clientes, lancamentos, contas, usuarios, hoje, addDias, reais, type ItemPedido } from '@eder/db';
import { and, eq, sql } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const Venda = z.object({
  vendedorId: z.number().int().positive(),
  clienteId: z.number().int().positive().nullable(),
  novoNome: z.string().trim().max(80).optional(), novoTelefone: z.string().trim().regex(/^[\d\s()+-]{0,20}$/).optional(),
  canal: z.enum(['balcao', 'whatsapp']),
  pagamento: z.enum(['pix', 'cartao', 'dinheiro', 'crediario']), parcelas: z.number().int().min(1).max(6),
  desconto: z.string().regex(/^(\d{1,6}([.,]\d{1,2})?)?$/),
  itens: z.array(z.object({ produtoId: z.number().int().positive(), tamanho: z.string().min(1).max(4), qtd: z.number().int().min(1).max(20) })).min(1).max(30),
});

// Venda no balcão ou fechada no WhatsApp: baixa o estoque, registra o vendedor e lança no caixa (ou no crediário).
export async function registrarVenda(entrada: unknown): Promise<{ erro: string }> {
  const u = await exigir('pedidos');
  const p = Venda.safeParse(entrada); if (!p.success) return { erro: 'Confira os itens, a forma de pagamento e o desconto.' };
  const d = p.data;
  if (d.pagamento === 'crediario' && !d.clienteId && !d.novoNome) return { erro: 'Venda no crediário precisa de cliente cadastrado.' };
  let codigo = '';
  try {
    await db.transaction(async (tx) => {
      const [vend] = await tx.select().from(usuarios).where(and(eq(usuarios.id, d.vendedorId), eq(usuarios.ativo, true))); if (!vend) throw new Error('Vendedor inválido.');
      const itens: ItemPedido[] = [];
      for (const it of d.itens) {
        const [prod] = await tx.select().from(produtos).where(eq(produtos.id, it.produtoId)); if (!prod || !(it.tamanho in prod.estoque)) throw new Error('Produto ou tamanho inválido.');
        const ok = await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb((${produtos.estoque}->>${it.tamanho})::int - ${it.qtd}))` })
          .where(and(eq(produtos.id, prod.id), sql`(${produtos.estoque}->>${it.tamanho})::int >= ${it.qtd}`)).returning({ id: produtos.id });
        if (!ok.length) throw new Error(`Sem estoque suficiente de ${prod.nome} (${it.tamanho}).`);
        itens.push({ produtoId: prod.id, nome: prod.nome, tamanho: it.tamanho, cor: prod.cores[0], qtd: it.qtd, preco: prod.precoPromo ?? prod.preco });
      }
      const bruto = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
      const desconto = d.desconto ? reais(d.desconto) : 0;
      if (desconto > bruto * 0.5) throw new Error('Desconto acima de 50% do valor: confira.');
      const total = bruto - desconto;
      let clienteId = d.clienteId;
      if (!clienteId && d.novoNome) [{ id: clienteId }] = await tx.insert(clientes).values({ nome: d.novoNome, telefone: d.novoTelefone?.replace(/\D/g, '') || null }).returning({ id: clientes.id });
      codigo = 'EM' + randomInt(100000, 999999);
      const cred = d.pagamento === 'crediario';
      const [ped] = await tx.insert(pedidos).values({ codigo, clienteId, canal: d.canal, itens, total, pagamento: d.pagamento, status: 'entregue', entrega: 'retirada', entregueEm: hoje(), pagoEm: cred ? null : new Date(), vendedorId: vend.id }).returning();
      if (cred) {
        const parc = Math.floor(total / d.parcelas), resto = total - parc * d.parcelas;
        await tx.insert(contas).values(Array.from({ length: d.parcelas }, (_, i) => ({ tipo: 'receber' as const, clienteId, descricao: `Crediário ${codigo} · parcela ${i + 1}/${d.parcelas}`, categoria: 'Crediário', valor: parc + (i === 0 ? resto : 0), vencimento: addDias(hoje(), 30 * (i + 1)), pedidoId: ped.id })));
      } else await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: 'Vendas', descricao: `Venda ${codigo} (${vend.nome})`, valor: total, data: hoje(), pedidoId: ped.id, criadoPor: u.id });
    });
  } catch (e) { return { erro: (e as Error).message.length < 120 ? (e as Error).message : 'Não foi possível registrar a venda.' }; }
  revalidatePath('/pedidos'); revalidatePath('/caixa'); revalidatePath('/');
  redirect(`/pedidos?st=todos&nova=${codigo}`);
}
