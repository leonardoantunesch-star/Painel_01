'use server';
import { z } from 'zod';
import { db, mensagens, analisarPorRegras } from '@eder/db';
import { dentroDoLimite } from '@/lib/dados';

const D = z.object({ nome: z.string().trim().min(2).max(80), contato: z.string().trim().max(120).optional(), nota: z.string().regex(/^[1-5]?$/).optional(), texto: z.string().trim().min(5).max(2000), site: z.string().max(0).optional() });
export async function enviarOpiniao(_: unknown, fd: FormData) {
  const p = D.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Escreva seu nome e a sua opinião (pelo menos algumas palavras).', ok: false };
  if (!(await dentroDoLimite('opiniao', 3, 10))) return { erro: 'Recebemos várias mensagens em pouco tempo. Tente de novo daqui a pouco.', ok: false };
  // A leitura por regras já entra aqui; o painel lê de novo com IA quando ela estiver ligada.
  await db.insert(mensagens).values({ canal: 'site', autorNome: p.data.nome, autorContato: p.data.contato || null, texto: p.data.texto, nota: p.data.nota ? Number(p.data.nota) : null, analise: analisarPorRegras(p.data.texto) });
  return { erro: '', ok: true };
}
