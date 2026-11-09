'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, resumos, perguntas, hoje } from '@eder/db';
import { exigir } from '@/lib/auth';
import { retrato } from '@/lib/dados';
import { resumoDiretoria, responderDono, iaLigada } from '@/lib/ia';
import { resumoPorRegras, respostaPorRegras } from '@/lib/textos';

export async function gerarResumo() {
  const u = await exigir('diretoria');
  const d = await retrato();
  const ia = await resumoDiretoria(d);
  await db.insert(resumos).values({ tipo: 'semana', periodo: hoje(), texto: ia ?? resumoPorRegras(d), fonte: ia ? 'ia' : 'regras', criadoPor: u.id });
  revalidatePath('/diretoria');
}

export async function perguntar(_: unknown, fd: FormData) {
  await exigir('diretoria');
  const p = z.string().trim().min(2).max(300).safeParse(fd.get('pergunta'));
  if (!p.success) return { pergunta: '', resposta: 'Escreva uma pergunta.', fonte: '' };
  const u = await exigir('diretoria');
  const d = await retrato();
  const ia = iaLigada ? await responderDono(p.data, d) : null;
  if (!ia) { await db.insert(perguntas).values({ tipo: 'pergunta', texto: p.data, feitaPor: u.id }); revalidatePath('/diretoria'); }
  return { pergunta: p.data, resposta: ia ?? respostaPorRegras(p.data, d), fonte: ia ? 'ia' : 'regras' };
}

export async function pedirResumoIA() {
  const u = await exigir('diretoria');
  await db.insert(perguntas).values({ tipo: 'resumo', texto: 'Resumo da semana para a diretoria', feitaPor: u.id });
  revalidatePath('/diretoria');
}
