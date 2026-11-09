'use server';
import { z } from 'zod';
import { randomInt } from 'crypto';
import { db, produtos, pedidos, clientes, type ItemPedido } from '@eder/db';
import { and, eq, sql } from 'drizzle-orm';
import { dentroDoLimite, loja } from '@/lib/dados';
import { criarPix, pixLigado, type Pix } from '@/lib/mp';

const Item = z.object({ produtoId: z.number().int().positive(), tamanho: z.string().max(4), cor: z.string().max(40), qtd: z.number().int().min(1).max(10) });
const Dados = z.object({
  nome: z.string().trim().min(2, 'Escreva seu nome.').max(80),
  whatsapp: z.string().trim().regex(/^[\d\s()+-]{10,20}$/, 'Escreva o WhatsApp com DDD, por exemplo 37 99999-9999.'),
  entrega: z.enum(['retirada', 'entrega']),
  endereco: z.string().trim().max(200).optional(),
  email: z.union([z.literal(''), z.string().trim().email('Confira o e-mail.').max(120)]).optional(),
  site: z.string().max(0).optional(), // campo-isca contra robôs
  itens: z.array(Item).min(1, 'Sua sacola está vazia.').max(30),
});
export type Resultado = { erro?: string; campo?: string; codigo?: string; link?: string; total?: number; pix?: Pix; pixErro?: boolean };
export async function usaPix() { return pixLigado(); }

export async function fecharPedido(entrada: unknown): Promise<Resultado> {
  const p = Dados.safeParse(entrada);
  if (!p.success) { const i = p.error.issues[0]; return { erro: i.message.startsWith('Invalid') || i.message.startsWith('Too') ? 'Confira os campos do pedido.' : i.message, campo: String(i.path[0] ?? '') }; }
  const d = p.data;
  if (d.entrega === 'entrega' && (!d.endereco || d.endereco.length < 8)) return { erro: 'Escreva o endereço de entrega.', campo: 'endereco' };
  if (pixLigado() && !d.email) return { erro: 'Escreva seu e-mail para receber o comprovante do Pix.', campo: 'email' };
  if (!(await dentroDoLimite('pedido', 5, 15))) return { erro: 'Muitos pedidos em pouco tempo. Tente de novo em alguns minutos ou chame no WhatsApp.' };
  const tel = d.whatsapp.replace(/\D/g, '');
  try {
    const r = await db.transaction(async (tx) => {
      // Preço e estoque vêm sempre do banco, nunca do navegador.
      const itens: ItemPedido[] = [];
      for (const it of d.itens) {
        const [prod] = await tx.select().from(produtos).where(and(eq(produtos.id, it.produtoId), eq(produtos.ativo, true)));
        if (!prod || !(it.tamanho in prod.estoque)) throw new Error('Um produto da sacola não está mais disponível.');
        const atual = await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb((${produtos.estoque}->>${it.tamanho})::int - ${it.qtd}))` })
          .where(and(eq(produtos.id, prod.id), sql`(${produtos.estoque}->>${it.tamanho})::int >= ${it.qtd}`)).returning({ id: produtos.id });
        if (!atual.length) throw new Error(`Acabou o tamanho ${it.tamanho} de ${prod.nome}. Ajuste a sacola.`);
        itens.push({ produtoId: prod.id, nome: prod.nome, tamanho: it.tamanho, cor: prod.cores.includes(it.cor) ? it.cor : prod.cores[0], qtd: it.qtd, preco: prod.precoPromo ?? prod.preco });
      }
      let [cli] = await tx.select().from(clientes).where(eq(clientes.telefone, tel));
      if (!cli) [cli] = await tx.insert(clientes).values({ nome: d.nome, telefone: tel }).returning();
      const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
      const codigo = 'EM' + randomInt(100000, 999999);
      await tx.insert(pedidos).values({ codigo, clienteId: cli.id, canal: 'loja', itens, total, pagamento: 'pix', entrega: d.entrega, endereco: d.entrega === 'entrega' ? d.endereco : null });
      return { codigo, total, itens };
    });
    const l = await loja();
    const txt = [`Olá, ${l.nome}! Fiz o pedido ${r.codigo} pelo site.`, '', ...r.itens.map((i) => `• ${i.qtd}x ${i.nome} (${i.tamanho}${i.cor ? ', ' + i.cor : ''})`), '', `Total das peças: ${(r.total / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`, d.entrega === 'entrega' ? `Entrega em: ${d.endereco}` : 'Vou retirar na loja.', '', 'Como faço o pagamento?'].join('\n');
    const num = l.whatsapp.replace(/\D/g, '').replace(/^55/, '');
    const link = num ? `https://wa.me/55${num}?text=${encodeURIComponent(txt)}` : '';
    if (pixLigado()) {
      try {
        const pix = await criarPix(r.codigo, r.total, d.email!, `Pedido ${r.codigo} · ${l.nome}`);
        await db.update(pedidos).set({ pix, externoId: pix.pagamentoId }).where(eq(pedidos.codigo, r.codigo));
        return { codigo: r.codigo, total: r.total, link, pix };
      } catch (e) { console.error('Pix:', (e as Error).message); return { codigo: r.codigo, total: r.total, link, pixErro: true }; }
    }
    return { codigo: r.codigo, total: r.total, link };
  } catch (e) {
    const m = (e as Error).message;
    return { erro: m.startsWith('Acabou') || m.startsWith('Um produto') ? m : 'Não foi possível registrar o pedido agora. Tente de novo.' };
  }
}
