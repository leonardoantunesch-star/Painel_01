import { cache } from 'react';
import 'server-only';
import { createHash } from 'crypto';
import { headers } from 'next/headers';
import { db, config, produtos, limites, imagens, pedidos, montarVitrine, VITRINE_PADRAO, type Vitrine } from '@eder/db';
import { and, asc, eq, gt, sql } from 'drizzle-orm';

export type Loja = { nome: string; whatsapp: string; pix: string; email: string; cidade: string; instagram: string };
export async function loja(): Promise<Loja> {
  try {
    const [c] = await db.select().from(config).where(eq(config.chave, 'loja'));
    return { nome: 'Eder Modas', whatsapp: '', pix: '', email: '', cidade: '', instagram: '', ...(c?.valor as object) };
  } catch { return { nome: 'Eder Modas', whatsapp: '', pix: '', email: '', cidade: '', instagram: '' }; }
}

// Textos da capa, avisos e seções, editados no painel (Loja online). Sem banco, usa o padrão.
export const vitrine = cache(async function vitrine(): Promise<Vitrine> {
  try {
    const [c] = await db.select().from(config).where(eq(config.chave, 'vitrine'));
    return montarVitrine(c?.valor);
  } catch { return VITRINE_PADRAO; }
});

export const catalogo = cache(async function catalogo() {
  return db.select().from(produtos).where(eq(produtos.ativo, true)).orderBy(asc(produtos.categoria), asc(produtos.nome));
});
export async function fotos(produtoId: number) {
  return db.select({ id: imagens.id, largura: imagens.largura, altura: imagens.altura }).from(imagens).where(eq(imagens.produtoId, produtoId)).orderBy(asc(imagens.ordem), asc(imagens.id));
}
export async function produto(slug: string) {
  const [p] = await db.select().from(produtos).where(and(eq(produtos.slug, slug), eq(produtos.ativo, true)));
  return p ?? null;
}

// Limite de envios por IP (o IP não é guardado: só um código derivado dele, apagado em 1 dia).
export async function dentroDoLimite(acao: string, max: number, minutos: number) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
  const chave = acao + ':' + createHash('sha256').update(ip + (process.env.LIMITE_SAL || 'eder')).digest('hex').slice(0, 24);
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(limites).where(and(eq(limites.chave, chave), gt(limites.em, new Date(Date.now() - minutos * 60e3))));
  if (r.n >= max) return false;
  await db.insert(limites).values({ chave });
  await db.delete(limites).where(sql`${limites.em} < now() - interval '1 day'`);
  return true;
}

// Mais vendidos de verdade: soma das peças vendidas nos últimos 90 dias (pedidos não cancelados).
export async function maisVendidos(limite = 8) {
  const r = await db.execute<{ id: number; q: number }>(sql`
    select (i->>'produtoId')::int as id, sum((i->>'qtd')::int)::int as q
    from ${pedidos}, jsonb_array_elements(${pedidos.itens}) i
    where ${pedidos.status} <> 'cancelado' and ${pedidos.criadoEm} > now() - interval '90 days'
    group by 1 order by 2 desc limit ${limite * 2}`);
  return [...r].map((x) => Number(x.id)).filter((id) => id > 0);
}
