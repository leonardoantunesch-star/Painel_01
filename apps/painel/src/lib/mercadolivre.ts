import 'server-only';
import { db, config, pedidos, produtos, lancamentos, importacoes, ml, cifrar, decifrar, hoje, addDias } from '@eder/db';
import { eq, sql } from 'drizzle-orm';

type Conexao = { userId: string; apelido: string; access: string; refresh: string; expira: number; conectadoEm: string; ultimaSync?: string };

export async function conexaoML(): Promise<Conexao | null> {
  const [c] = await db.select().from(config).where(eq(config.chave, 'mercadolivre'));
  return (c?.valor as Conexao) ?? null;
}
export async function salvarConexaoML(t: ml.TokensML, apelido: string) {
  const valor: Conexao = { userId: t.userId, apelido, access: cifrar(t.access), refresh: cifrar(t.refresh), expira: t.expira, conectadoEm: new Date().toISOString() };
  await db.insert(config).values({ chave: 'mercadolivre', valor }).onConflictDoUpdate({ target: config.chave, set: { valor } });
}
export async function desconectarML() { await db.delete(config).where(eq(config.chave, 'mercadolivre')); }

// Token válido: renova sozinho quando expira (o token do Mercado Livre dura 6 h; o refresh troca a cada uso).
async function acesso(c: Conexao) {
  if (Date.now() < c.expira) return decifrar(c.access);
  const t = await ml.renovar(decifrar(c.refresh));
  const valor: Conexao = { ...c, access: cifrar(t.access), refresh: cifrar(t.refresh), expira: t.expira };
  await db.update(config).set({ valor }).where(eq(config.chave, 'mercadolivre'));
  return t.access;
}

// Importa as vendas pagas: cada venda vira pedido "marketplace", entrada no caixa e saída com a tarifa do Mercado Livre.
// Se o SKU do anúncio for o endereço do produto (slug) ou "EM-<id>", a peça é ligada ao produto e o estoque baixa.
export async function sincronizarML(usuarioId: number | null, dias?: number) {
  const c = await conexaoML(); if (!c) throw new Error('Mercado Livre não conectado.');
  const desde = dias ? addDias(hoje(), -dias) : c.ultimaSync ? addDias(c.ultimaSync, -2) : addDias(hoje(), -30);
  const vendas = await ml.vendasPagas(await acesso(c), c.userId, desde);
  const ps = await db.select({ id: produtos.id, slug: produtos.slug, nome: produtos.nome }).from(produtos);
  const porSku = new Map<string, number>(); for (const p of ps) { porSku.set(p.slug.toLowerCase(), p.id); porSku.set(`em-${p.id}`, p.id); }
  let novas = 0, ligadas = 0;
  for (const v of vendas) {
    const itens = v.itens.map((i) => ({ produtoId: porSku.get(i.sku.toLowerCase()) ?? 0, nome: i.titulo, tamanho: i.tamanho, qtd: i.qtd, preco: i.preco }));
    const ok = await db.transaction(async (tx) => {
      const quando = new Date(v.data + 'T12:00:00-03:00');
      const ped = await tx.insert(pedidos).values({ codigo: 'ML' + v.id.slice(-10), canal: 'marketplace', externoId: 'ml:' + v.id, itens, total: v.total, pagamento: 'cartao', status: 'pago', criadoEm: quando, pagoEm: quando }).onConflictDoNothing().returning({ id: pedidos.id });
      if (!ped.length) return false;
      await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: 'Vendas marketplace', descricao: `Mercado Livre ${v.id}`, valor: v.total, data: v.data, pedidoId: ped[0].id, criadoPor: usuarioId });
      if (v.taxa > 0) await tx.insert(lancamentos).values({ tipo: 'saida', categoria: 'Taxas', descricao: `Tarifa Mercado Livre (${v.id})`, valor: v.taxa, data: v.data, pedidoId: ped[0].id, criadoPor: usuarioId });
      for (const it of itens) if (it.produtoId && it.tamanho !== '-') {
        await tx.update(produtos).set({ estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + it.tamanho + '}'}::text[], to_jsonb(greatest(0, coalesce((${produtos.estoque}->>${it.tamanho})::int, 0) - ${it.qtd})))` }).where(eq(produtos.id, it.produtoId));
        ligadas++;
      }
      return true;
    });
    if (ok) novas++;
  }
  const atual = await conexaoML();
  if (atual) await db.update(config).set({ valor: { ...atual, ultimaSync: hoje() } }).where(eq(config.chave, 'mercadolivre'));
  await db.insert(importacoes).values({ origem: 'Mercado Livre (API)', arquivo: `desde ${desde}`, linhas: vendas.length, novas, feitaPor: usuarioId });
  return { total: vendas.length, novas, ligadas };
}
