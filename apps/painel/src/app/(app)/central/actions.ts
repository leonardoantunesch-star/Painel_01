'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db, mensagens } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';
import { analisar, sugerirResposta } from '@/lib/ia';
import { loja } from '@/lib/dados';
import { enviarTexto, waEnvio } from '@/lib/whatsapp';

const Nova = z.object({ canal: z.enum(['avaliacao', 'email', 'pesquisa', 'whatsapp', 'site']), autorNome: z.string().trim().min(1).max(80), texto: z.string().trim().min(3).max(3000), nota: z.string().optional() });
export async function registrar(_: unknown, fd: FormData) {
  await exigir('central');
  const p = Nova.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Preencha o canal, o nome e o texto da mensagem.' };
  const nota = p.data.nota ? Number(p.data.nota) : null;
  const [m] = await db.insert(mensagens).values({ canal: p.data.canal, autorNome: p.data.autorNome, texto: p.data.texto, nota: nota && nota >= 1 && nota <= 5 ? nota : null, analise: await analisar(p.data.texto) }).returning();
  revalidatePath('/central'); redirect(`/central/${m.id}`);
}

export async function sugerir(id: number) {
  await exigir('central');
  const [m] = await db.select().from(mensagens).where(eq(mensagens.id, z.number().int().parse(id)));
  if (!m) return { texto: '', fonte: 'regras' as const };
  return sugerirResposta(m.autorNome.replace(' (exemplo)', ''), m.texto, m.analise, (await loja()).nome);
}

export async function reanalisar(fd: FormData) {
  await exigir('central');
  const id = Number(fd.get('id')); const [m] = await db.select().from(mensagens).where(eq(mensagens.id, id)); if (!m) return;
  await db.update(mensagens).set({ analise: await analisar(m.texto) }).where(eq(mensagens.id, id));
  revalidatePath(`/central/${id}`);
}

export async function salvarResposta(id: number, resposta: string) {
  await exigir('central');
  const r = z.string().trim().min(1).max(3000).parse(resposta);
  await db.update(mensagens).set({ resposta: r, status: 'respondida', respondidaEm: new Date() }).where(eq(mensagens.id, z.number().int().parse(id)));
  revalidatePath('/central'); revalidatePath(`/central/${id}`);
}

export async function arquivar(fd: FormData) {
  await exigir('central');
  const id = Number(fd.get('id'));
  await db.update(mensagens).set({ status: 'arquivada' }).where(eq(mensagens.id, id));
  revalidatePath('/central'); redirect('/central');
}

// Responde direto pelo WhatsApp Business (só mensagens do WhatsApp, dentro de 24 h da mensagem do cliente).
export async function enviarWhatsApp(id: number, resposta: string): Promise<{ erro: string }> {
  await exigir('central');
  const texto = z.string().trim().min(1).max(3000).parse(resposta);
  const [m] = await db.select().from(mensagens).where(eq(mensagens.id, z.number().int().parse(id)));
  if (!m || m.canal !== 'whatsapp' || !m.autorContato || !waEnvio()) return { erro: 'Esta mensagem não pode ser respondida pelo WhatsApp Business.' };
  if (Date.now() - m.recebidaEm.getTime() > 24 * 36e5) return { erro: 'Passaram mais de 24 horas: a Meta só permite mensagens de modelo aprovado. Copie o texto e envie pelo celular.' };
  try { await enviarTexto(m.autorContato, texto); } catch (e) { return { erro: 'O WhatsApp recusou o envio: ' + (e as Error).message }; }
  await db.update(mensagens).set({ resposta: texto, status: 'respondida', respondidaEm: new Date() }).where(eq(mensagens.id, m.id));
  revalidatePath('/central'); revalidatePath(`/central/${m.id}`);
  return { erro: '' };
}
