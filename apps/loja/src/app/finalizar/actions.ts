'use server';
import { z } from 'zod';
import { randomInt, createHash } from 'crypto';
import { db, produtos, pedidos, clientes, type ItemPedido } from '@eder/db';
import { and, eq, sql } from 'drizzle-orm';
import { dentroDoLimite, loja } from '@/lib/dados';
import type { Pix } from '@/lib/mp';
import { pagamentoLigado, criarPixPedido, criarCartao } from '@/lib/pagamento';
import { precoPix, resumoCompra } from '@/lib/precos';
import { validarFrete } from '@/lib/frete';
import { telefoneBrasil } from '@/lib/validacao';
import { contato, whatsappUrl } from '@/lib/contato';

const Item = z.object({ produtoId: z.number().int().positive(), tamanho: z.string().max(4), cor: z.string().max(40), qtd: z.number().int().min(1).max(10) });
const Dados = z.object({
  chave: z.string().uuid(),
  nome: z.string().trim().min(2, 'Escreva seu nome.').max(80),
  whatsapp: z.string().trim().max(20).refine(v => !!telefoneBrasil(v), 'Escreva o WhatsApp com DDD.'),
  pagamento: z.enum(['pix','cartao']), entrega: z.enum(['retirada','entrega']),
  endereco: z.string().trim().max(200).optional(), cep: z.string().regex(/^\d{8}$/).optional(), freteToken: z.string().max(2000).optional(),
  email: z.string().trim().email('Confira o e-mail.').max(120), site: z.string().max(0).optional(),
  itens: z.array(Item).min(1, 'Sua sacola está vazia.').max(30),
});
export type Resultado = { erro?: string; campo?: string; codigo?: string; link?: string; total?: number; pix?: Pix; pixErro?: boolean; cartaoUrl?: string; pagamentoErro?: boolean };
export async function usaPix() { return pagamentoLigado(); }

export async function fecharPedido(entrada: unknown): Promise<Resultado> {
  const p = Dados.safeParse(entrada);
  if (!p.success) { const i = p.error.issues[0]; return { erro: i.message.startsWith('Invalid') || i.message.startsWith('Too') ? 'Confira os campos do pedido.' : i.message, campo: String(i.path[0] ?? '') }; }
  const d = p.data;
  if (d.entrega === 'entrega' && (!d.endereco || d.endereco.length < 8 || !d.cep || !d.freteToken)) return { erro: 'Informe o endereço completo com cidade e estado e calcule o frete.', campo: 'endereco' };
  if (!pagamentoLigado()) return { erro: 'O pagamento online está temporariamente indisponível. Fale com a loja.' };
  const hash = createHash('sha256').update(JSON.stringify(d)).digest('hex');
  const externo = `checkout:${d.chave}`;
  try {
    if (!(await dentroDoLimite('pedido', 5, 15))) return { erro: 'Muitas tentativas. Aguarde alguns minutos ou fale com a loja.' };
    let [pedido] = await db.select().from(pedidos).where(and(eq(pedidos.canal, 'loja'), eq(pedidos.externoId, externo)));
    if (pedido && pedido.checkout?.hash !== hash) return { erro: 'Este pedido já foi registrado. Confira sua conta antes de iniciar outra compra.' };
    if (!pedido) {
      pedido = await db.transaction(async tx => {
        const itens: ItemPedido[] = [];
        const originais: { produtoId: number; categoria: string; preco: number; qtd: number }[] = [];
        for (const it of d.itens) {
          const [prod] = await tx.select().from(produtos).where(and(eq(produtos.id, it.produtoId), eq(produtos.ativo, true)));
          if (!prod || !(it.tamanho in prod.estoque)) throw new Error('Um produto da sacola não está mais disponível.');
          const ok = await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb((${produtos.estoque}->>${it.tamanho})::int - ${it.qtd}))` }).where(and(eq(produtos.id, prod.id), sql`(${produtos.estoque}->>${it.tamanho})::int >= ${it.qtd}`)).returning({ id: produtos.id });
          if (!ok.length) throw new Error(`Acabou o tamanho ${it.tamanho} de ${prod.nome}. Ajuste a sacola.`);
          const preco = prod.precoPromo ?? prod.preco;
          originais.push({ produtoId: prod.id, categoria: prod.categoria, preco, qtd: it.qtd });
          itens.push({ produtoId: prod.id, nome: prod.nome, tamanho: it.tamanho, cor: prod.cores.includes(it.cor) ? it.cor : prod.cores[0], qtd: it.qtd, preco: d.pagamento === 'pix' ? precoPix(preco) : preco });
        }
        const frete = d.entrega === 'entrega' ? validarFrete(d.freteToken!, d.cep!, originais) : null;
        const resumo = resumoCompra(originais, d.pagamento, frete?.valor || 0);
        const tel = d.whatsapp.replace(/\D/g, '');
        let [cli] = await tx.select().from(clientes).where(eq(clientes.telefone, tel));
        if (!cli) [cli] = await tx.insert(clientes).values({ nome: d.nome, telefone: tel }).returning();
        const codigo = 'EM' + randomInt(100000, 999999);
        const [novo] = await tx.insert(pedidos).values({ codigo, clienteId: cli.id, canal: 'loja', itens, total: resumo.total, pagamento: d.pagamento, entrega: d.entrega, externoId: externo,
          endereco: frete ? `${d.endereco}; CEP ${d.cep}. ${frete.nome}; frete R$ ${(frete.valor/100).toFixed(2)}; prazo estimado ${frete.dias} dias úteis após postagem.` : null,
          checkout: { ...resumo, chave: d.chave, hash, ...(frete ? { cep: d.cep, servico: frete.nome, dias: frete.dias } : {}) },
        }).returning();
        return novo;
      });
    }
    const l = await loja();
    const link = `${whatsappUrl(l.whatsapp || contato.telefone)}?text=${encodeURIComponent(`Olá! Gostaria de falar sobre o pedido ${pedido.codigo}.`)}`;
    if (pedido.status !== 'aguardando') return { codigo: pedido.codigo, total: pedido.total, link };
    try {
      if (d.pagamento === 'pix') {
        const pix = pedido.pix || await criarPixPedido(pedido.codigo, pedido.total, d.email, d.chave);
        if (!pedido.pix) await db.update(pedidos).set({ pix }).where(eq(pedidos.id, pedido.id));
        return { codigo: pedido.codigo, total: pedido.total, link, pix };
      }
      const cartaoUrl = pedido.checkout?.cartaoUrl || await criarCartao(pedido.codigo, pedido.total, d.email, d.chave);
      if (!pedido.checkout?.cartaoUrl) await db.update(pedidos).set({ checkout: { ...pedido.checkout!, cartaoUrl } }).where(eq(pedidos.id, pedido.id));
      return { codigo: pedido.codigo, total: pedido.total, link, cartaoUrl };
    } catch (e) {
      console.error('Falha na criação do pagamento do pedido.');
      return { codigo: pedido.codigo, total: pedido.total, link, pagamentoErro: true };
    }
  } catch (e) {
    const m = (e as Error).message;
    return { erro: /^(Acabou|Um produto|Calcule o frete)/.test(m) ? m : 'Não foi possível registrar o pedido. Tente novamente; sua tentativa não será duplicada.' };
  }
}
