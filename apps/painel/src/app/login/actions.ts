'use server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { db, usuarios } from '@eder/db';
import { eq } from 'drizzle-orm';
import { bloqueado, criarSessao, encerrarSessao, registrarFalha } from '@/lib/auth';

const Dados = z.object({ email: z.string().trim().toLowerCase().email().max(120), senha: z.string().min(1).max(200) });
// Hash de comparação para não revelar, pelo tempo de resposta, se o e-mail existe.
const FALSO = bcrypt.hashSync('nexora-hash-falso', 11);

export async function entrar(_: unknown, fd: FormData): Promise<{ erro: string; email?: string }> {
  const p = Dados.safeParse({ email: fd.get('email'), senha: fd.get('senha') });
  const email0 = String(fd.get('email') || '').slice(0, 120);
  if (!p.success) return { erro: 'Confira o e-mail e a senha.', email: email0 };
  const { email, senha } = p.data;
  if (await bloqueado(email)) return { erro: 'Muitas tentativas. Espere 15 minutos e tente de novo.', email };
  const [u] = await db.select().from(usuarios).where(eq(usuarios.email, email));
  const ok = await bcrypt.compare(senha, u?.senhaHash ?? FALSO);
  if (!u || !ok || !u.ativo) { await registrarFalha(email); return { erro: 'E-mail ou senha incorretos.', email }; }
  await criarSessao(u.id, u.senhaHash);
  redirect(u.trocarSenha ? '/senha' : '/');
}

export async function sair() { await encerrarSessao(); redirect('/login'); }
