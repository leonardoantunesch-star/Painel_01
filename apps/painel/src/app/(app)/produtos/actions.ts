'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, produtos, reais } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const IMGS = ['camiseta', 'camisa', 'calca', 'bermuda', 'jaqueta', 'cinto'];
const P = z.object({
  id: z.coerce.number().int().optional(), nome: z.string().trim().min(2).max(80), categoria: z.string().trim().min(2).max(40), descricao: z.string().trim().max(600),
  preco: z.string().regex(/^\d{1,6}([.,]\d{1,2})?$/), precoPromo: z.string().regex(/^(\d{1,6}([.,]\d{1,2})?)?$/), custo: z.string().regex(/^(\d{1,6}([.,]\d{1,2})?)?$/).optional(), cores: z.string().max(200), estoque: z.string().regex(/^(\s*[A-Za-z0-9]{1,4}\s*[:=]\s*\d{1,4}\s*,?)*\s*$/),
  imagem: z.enum(IMGS as [string, ...string[]]), ativo: z.string().optional(), destaque: z.string().optional(),
});
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function salvarProduto(_: unknown, fd: FormData) {
  await exigir('produtos');
  const p = P.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Confira: preço (ex.: 89,90), estoque no formato P:3, M:5, G:2.', ok: '' };
  const d = p.data;
  const estoque = Object.fromEntries(d.estoque.split(',').map((x) => x.split(/[:=]/).map((y) => y.trim())).filter((x) => x[0]).map(([k, v]) => [k.toUpperCase(), Number(v)]));
  // Peça com foto (enviada pelo painel ou da pasta de fotos da loja) mantém a foto; a ilustração só vale para quem não tem.
  const vals = { nome: d.nome, categoria: d.categoria, descricao: d.descricao, preco: reais(d.preco), precoPromo: d.precoPromo ? reais(d.precoPromo) : null, ...(d.custo ? { custo: reais(d.custo) } : {}), cores: d.cores.split(',').map((c) => c.trim()).filter(Boolean).slice(0, 8), estoque, imagem: `/produtos/${d.imagem}.svg`, ativo: d.ativo === 'on', destaque: d.destaque === 'on' };
  if (vals.precoPromo !== null && vals.precoPromo >= vals.preco) return { erro: 'O preço promocional precisa ser menor que o preço normal.', ok: '' };
  try {
    if (d.id) { const [atual] = await db.select({ imagem: produtos.imagem }).from(produtos).where(eq(produtos.id, d.id)); await db.update(produtos).set({ ...vals, imagem: atual?.imagem && !atual.imagem.endsWith('.svg') ? atual.imagem : vals.imagem, exemplo: false }).where(eq(produtos.id, d.id)); }
    else await db.insert(produtos).values({ ...vals, slug: slug(d.nome) + '-' + Date.now().toString(36).slice(-4) });
  } catch { return { erro: 'Não foi possível salvar. Tente outro nome.', ok: '' }; }
  revalidatePath('/produtos'); return { erro: '', ok: 'Produto salvo. A loja já mostra a mudança.' };
}
