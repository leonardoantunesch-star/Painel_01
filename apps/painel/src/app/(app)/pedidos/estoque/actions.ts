'use server';
import { z } from 'zod';
import { randomInt } from 'crypto';
import { revalidatePath } from 'next/cache';
import { db, produtos, pedidos, lancamentos, movimentos, hoje, reais, type ItemPedido } from '@eder/db';
import { eq, sql } from 'drizzle-orm';
import { exigir } from '@/lib/auth';
import { MOTIVOS_ENTRADA, MOTIVOS_BAIXA } from './motivos';


const Linha = z.object({ produtoId: z.number().int().positive(), tamanho: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,4}$/, 'Tamanho: use até 4 letras ou números (P, M, GG, 40...).'), qtd: z.number().int().min(1, 'Quantidade mínima: 1.').max(999) });
const Mov = z.object({
  tipo: z.enum(['entrada', 'baixa']),
  motivo: z.string(),
  obs: z.string().trim().max(200).optional(),
  valor: z.string().trim().max(12).optional(),
  pagamento: z.enum(['pix', 'cartao', 'dinheiro']).optional(),
  itens: z.array(Linha).min(1, 'Adicione pelo menos uma peça.').max(40),
});
export type Resultado = { erro?: string; ok?: string };

// Coloca peças no estoque ou dá baixa. "Vendido na loja" também registra a venda e a entrada no caixa.
export async function movimentar(input: unknown): Promise<Resultado> {
  const u = await exigir('pedidos');
  const p = Mov.safeParse(input); if (!p.success) return { erro: p.error.issues[0].message };
  const d = p.data;
  const motivos: readonly string[] = d.tipo === 'entrada' ? MOTIVOS_ENTRADA : MOTIVOS_BAIXA;
  if (!motivos.includes(d.motivo)) return { erro: 'Escolha o motivo.' };
  if (d.motivo === 'Outro' && !d.obs) return { erro: 'Conte em poucas palavras o motivo na observação.' };
  const venda = d.tipo === 'baixa' && d.motivo === 'Vendido na loja';
  const valor = venda ? reais(d.valor || '') : 0;
  if (venda && !(valor > 0)) return { erro: 'Informe o valor total recebido pela venda (ex.: 159,90).' };
  if (venda && !d.pagamento) return { erro: 'Escolha a forma de pagamento.' };
  try {
    const r = await db.transaction(async (tx) => {
      const itens: ItemPedido[] = [];
      for (const it of d.itens) {
        const [pr] = await tx.select().from(produtos).where(eq(produtos.id, it.produtoId)).for('update');
        if (!pr) throw new Error('Produto não encontrado.');
        const atual = pr.estoque[it.tamanho] ?? 0;
        if (d.tipo === 'baixa') {
          if (!(it.tamanho in pr.estoque)) throw new Error(`${pr.nome} não tem o tamanho ${it.tamanho}.`);
          if (atual < it.qtd) throw new Error(`${pr.nome} ${it.tamanho}: só há ${atual} no estoque.`);
        }
        const novo = d.tipo === 'entrada' ? atual + it.qtd : atual - it.qtd;
        await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb(${novo}::int))` }).where(eq(produtos.id, pr.id));
        itens.push({ produtoId: pr.id, nome: pr.nome, tamanho: it.tamanho, qtd: it.qtd, preco: pr.precoPromo ?? pr.preco });
      }
      let pedidoId: number | null = null; let codigo = '';
      if (venda) {
        codigo = 'EM' + randomInt(100000, 999999);
        const [ped] = await tx.insert(pedidos).values({ codigo, canal: 'balcao', itens, total: valor, pagamento: d.pagamento!, status: 'entregue', entrega: 'retirada', entregueEm: hoje(), pagoEm: new Date(), vendedorId: u.id }).returning();
        pedidoId = ped.id;
        await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: 'Vendas', descricao: `Venda ${codigo} (baixa no estoque, ${u.nome})`, valor, data: hoje(), pedidoId, criadoPor: u.id });
      }
      await tx.insert(movimentos).values(d.itens.map((it) => ({ produtoId: it.produtoId, tamanho: it.tamanho, qtd: it.qtd, tipo: d.tipo, motivo: d.motivo, obs: d.obs || null, valor: venda ? valor : null, pedidoId, usuarioId: u.id })));
      return { codigo, pecas: d.itens.reduce((s, i) => s + i.qtd, 0) };
    });
    revalidatePath('/pedidos'); revalidatePath('/produtos'); revalidatePath('/caixa'); revalidatePath('/pedidos/estoque'); revalidatePath('/analise');
    const n = `${r.pecas} ${r.pecas === 1 ? 'peça' : 'peças'}`;
    if (d.tipo === 'entrada') return { ok: `${n} colocada${r.pecas === 1 ? '' : 's'} no estoque.` };
    return { ok: venda ? `Baixa de ${n} feita e venda ${r.codigo} registrada no caixa.` : `Baixa de ${n} feita no estoque.` };
  } catch (e) { return { erro: (e as Error).message }; }
}
