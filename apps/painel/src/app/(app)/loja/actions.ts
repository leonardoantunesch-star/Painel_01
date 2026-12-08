'use server';
import { revalidatePath } from 'next/cache';
import { db, config, produtos, montarVitrine, linkSeguro } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

// Em caso de erro, devolve o que foi digitado para o formulário não apagar os campos.
type Estado = { erro: string; ok: string; v?: Record<string, string> };
const digitado = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([k, x]) => typeof x === 'string' && !k.startsWith('$')).map(([k, x]) => [k, String(x)]));
const t = (fd: FormData, k: string) => String(fd.get(k) ?? '');

async function salvo() {
  const [c] = await db.select().from(config).where(eq(config.chave, 'vitrine'));
  return montarVitrine(c?.valor);
}
async function gravar(valor: unknown) {
  await db.insert(config).values({ chave: 'vitrine', valor }).onConflictDoUpdate({ target: config.chave, set: { valor } });
  revalidatePath('/loja');
}

// Capa da página inicial: título, subtítulo e os dois links embaixo.
export async function salvarCapa(_: Estado, fd: FormData): Promise<Estado> {
  await exigir('loja');
  const v = await salvo();
  const titulo = t(fd, 'titulo').trim();
  if (titulo.length < 3) return { erro: 'O título precisa ter pelo menos 3 letras.', ok: '', v: digitado(fd) };
  for (const k of ['link1', 'link2']) if (t(fd, k).trim() && !linkSeguro(t(fd, k))) return { erro: 'Os links precisam começar com / (página da loja) ou https://.', ok: '', v: digitado(fd) };
  v.capa = { titulo, subtitulo: t(fd, 'subtitulo'), botao1: t(fd, 'botao1'), link1: t(fd, 'link1'), botao2: t(fd, 'botao2'), link2: t(fd, 'link2') };
  await gravar(montarVitrine(v));
  return { erro: '', ok: 'Capa salva. A loja já mostra o texto novo.' };
}

// Faixa preta do topo: até 4 avisos, cada um com link opcional.
export async function salvarAvisos(_: Estado, fd: FormData): Promise<Estado> {
  await exigir('loja');
  const v = await salvo();
  const avisos = [0, 1, 2, 3].map((i) => ({ texto: t(fd, `aviso${i}`).trim(), link: t(fd, `link${i}`).trim() })).filter((a) => a.texto);
  if (avisos.some((a) => a.link && !linkSeguro(a.link))) return { erro: 'Os links precisam começar com / (página da loja) ou https://.', ok: '', v: digitado(fd) };
  v.avisos = avisos;
  await gravar(montarVitrine(v));
  return { erro: '', ok: avisos.length ? 'Avisos salvos.' : 'Faixa de avisos escondida (nenhum aviso preenchido).' };
}

// Títulos das seções: vitrine de destaques e texto sobre a loja.
export async function salvarSecoes(_: Estado, fd: FormData): Promise<Estado> {
  await exigir('loja');
  const v = await salvo();
  v.destaques = { titulo: t(fd, 'dTitulo'), texto: t(fd, 'dTexto') };
  v.sobre = { titulo: t(fd, 'sTitulo'), texto: t(fd, 'sTexto') };
  await gravar(montarVitrine(v));
  return { erro: '', ok: 'Seções salvas.' };
}

// Liga e desliga, direto da lista: peça visível na loja e peça na vitrine de destaques.
export async function alternarProduto(fd: FormData) {
  await exigir('loja');
  const id = Number(fd.get('id')); const campo = String(fd.get('campo'));
  if (!Number.isInteger(id) || !['ativo', 'destaque'].includes(campo)) return;
  const [p] = await db.select({ ativo: produtos.ativo, destaque: produtos.destaque }).from(produtos).where(eq(produtos.id, id));
  if (!p) return;
  await db.update(produtos).set(campo === 'ativo' ? { ativo: !p.ativo } : { destaque: !p.destaque }).where(eq(produtos.id, id));
  revalidatePath('/loja'); revalidatePath('/produtos');
}
