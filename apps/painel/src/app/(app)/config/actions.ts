'use server';
import { desconectarML } from '@/lib/mercadolivre';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { revalidatePath } from 'next/cache';
import { db, config, usuarios } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const Loja = z.object({ nome: z.string().trim().min(1).max(60), whatsapp: z.string().trim().regex(/^[\d\s()+-]{0,20}$/), pix: z.string().trim().max(80), email: z.union([z.literal(''), z.string().trim().email().max(120)]), cidade: z.string().trim().max(60), instagram: z.string().trim().max(60) });
export async function salvarLoja(_: unknown, fd: FormData) {
  await exigir('config');
  const p = Loja.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Confira os campos (WhatsApp só com números, e-mail válido).', ok: '' };
  await db.insert(config).values({ chave: 'loja', valor: p.data }).onConflictDoUpdate({ target: config.chave, set: { valor: p.data } });
  revalidatePath('/', 'layout'); return { erro: '', ok: 'Dados da loja salvos.' };
}

const Novo = z.object({ nome: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email().max(120), papel: z.enum(['dono', 'financeiro', 'atendimento']) });
export async function criarUsuario(_: unknown, fd: FormData) {
  await exigir('config');
  const p = Novo.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Preencha nome, e-mail válido e perfil.', ok: '' };
  const senha = randomBytes(9).toString('base64url');
  try { await db.insert(usuarios).values({ ...p.data, senhaHash: await bcrypt.hash(senha, 11) }); }
  catch { return { erro: 'Já existe um usuário com esse e-mail.', ok: '' }; }
  revalidatePath('/config');
  return { erro: '', ok: `Usuário criado. Senha provisória (aparece só agora): ${senha}` };
}

export async function alternarAtivo(fd: FormData) {
  const u = await exigir('config');
  const id = Number(fd.get('id')); if (!Number.isInteger(id) || id === u.id) return;
  const [x] = await db.select().from(usuarios).where(eq(usuarios.id, id)); if (!x) return;
  await db.update(usuarios).set({ ativo: !x.ativo }).where(eq(usuarios.id, id));
  revalidatePath('/config');
}

// Número do WhatsApp autorizado a usar o assistente do dono (só para perfis dono e financeiro).
export async function salvarWhatsapp(fd: FormData) {
  await exigir('config');
  const id = Number(fd.get('id')); const d = String(fd.get('whatsapp') || '').replace(/\D/g, '');
  if (!Number.isInteger(id) || (d && (d.length < 10 || d.length > 13))) return;
  await db.update(usuarios).set({ whatsapp: d ? (d.startsWith('55') && d.length >= 12 ? d : '55' + d) : null }).where(eq(usuarios.id, id));
  revalidatePath('/config');
}

export async function desconectarMLAcao() {
  const u = await exigir('config'); if (u.papel !== 'dono') return;
  await desconectarML();
  revalidatePath('/config');
}
