'use server';
import sharp from 'sharp';
import { revalidatePath } from 'next/cache';
import { db, imagens, produtos } from '@eder/db';
import { and, asc, eq, sql } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif'];
const MAX = 10 * 1024 * 1024;

async function capa(produtoId: number) {
  const [p] = await db.select({ id: imagens.id }).from(imagens).where(eq(imagens.produtoId, produtoId)).orderBy(asc(imagens.ordem), asc(imagens.id)).limit(1);
  if (p) await db.update(produtos).set({ imagem: `/img/${p.id}` }).where(eq(produtos.id, produtoId));
}

// Recebe fotos do celular ou do computador, gira conforme a câmera, reduz para até 1200 x 1500 e salva em WebP.
// Os dados da câmera (localização, modelo do aparelho) são descartados na conversão.
export async function enviarFotos(_: unknown, fd: FormData): Promise<{ erro: string; ok: string }> {
  await exigir('produtos');
  const produtoId = Number(fd.get('produtoId')); if (!Number.isInteger(produtoId)) return { erro: 'Produto inválido.', ok: '' };
  const arquivos = fd.getAll('fotos').filter((f): f is File => f instanceof File && f.size > 0).slice(0, 8);
  if (!arquivos.length) return { erro: 'Escolha pelo menos uma foto.', ok: '' };
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(imagens).where(eq(imagens.produtoId, produtoId));
  if (n + arquivos.length > 8) return { erro: 'Cada produto pode ter até 8 fotos.', ok: '' };
  let feitas = 0;
  for (const f of arquivos) {
    if (!TIPOS.includes(f.type)) return { erro: `"${f.name}" não é uma foto aceita (JPG, PNG, WebP ou HEIC).`, ok: '' };
    if (f.size > MAX) return { erro: `"${f.name}" passa de 10 MB.`, ok: '' };
    try {
      const { data, info } = await sharp(Buffer.from(await f.arrayBuffer()), { limitInputPixels: 50e6 }).rotate().resize(1200, 1500, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
      await db.insert(imagens).values({ produtoId, ordem: n + feitas, largura: info.width, altura: info.height, dados: data });
      feitas++;
    } catch { return { erro: `Não consegui ler "${f.name}". Tente outra foto.`, ok: '' }; }
  }
  await capa(produtoId);
  revalidatePath('/produtos');
  return { erro: '', ok: `${feitas} foto${feitas === 1 ? '' : 's'} enviada${feitas === 1 ? '' : 's'}.` };
}

export async function removerFoto(fd: FormData) {
  await exigir('produtos');
  const id = Number(fd.get('id')), produtoId = Number(fd.get('produtoId'));
  await db.delete(imagens).where(and(eq(imagens.id, id), eq(imagens.produtoId, produtoId)));
  const [resto] = await db.select({ id: imagens.id }).from(imagens).where(eq(imagens.produtoId, produtoId)).limit(1);
  if (!resto) { const [p] = await db.select().from(produtos).where(eq(produtos.id, produtoId)); if (p?.imagem?.startsWith('/img/')) await db.update(produtos).set({ imagem: '/produtos/camiseta.svg' }).where(eq(produtos.id, produtoId)); }
  else await capa(produtoId);
  revalidatePath('/produtos');
}

export async function tornarCapa(fd: FormData) {
  await exigir('produtos');
  const id = Number(fd.get('id')), produtoId = Number(fd.get('produtoId'));
  await db.update(imagens).set({ ordem: sql`${imagens.ordem} + 1` }).where(eq(imagens.produtoId, produtoId));
  await db.update(imagens).set({ ordem: 0 }).where(and(eq(imagens.id, id), eq(imagens.produtoId, produtoId)));
  await capa(produtoId); revalidatePath('/produtos');
}
