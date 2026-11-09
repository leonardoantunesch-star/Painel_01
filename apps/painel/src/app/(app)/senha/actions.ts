'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { db, usuarios } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigirMesmoProvisoria, criarSessao } from '@/lib/auth';

export async function trocar(_: unknown, fd: FormData): Promise<{ erro: string }> {
  const u = await exigirMesmoProvisoria();
  const atual = String(fd.get('atual') || ''), nova = String(fd.get('nova') || ''), conf = String(fd.get('conf') || '');
  const [r] = await db.select().from(usuarios).where(eq(usuarios.id, u.id));
  if (!(await bcrypt.compare(atual, r.senhaHash))) return { erro: 'A senha atual não confere.' };
  if (nova.length < 10 || nova.length > 200) return { erro: 'A nova senha precisa ter de 10 a 200 caracteres.' };
  if (nova !== conf) return { erro: 'A confirmação não é igual à nova senha.' };
  if (nova === atual) return { erro: 'A nova senha precisa ser diferente da atual.' };
  const hash = await bcrypt.hash(nova, 11);
  await db.update(usuarios).set({ senhaHash: hash, trocarSenha: false }).where(eq(usuarios.id, u.id));
  // Sessões abertas em outros aparelhos com a senha antiga caem; esta continua, com a versão nova.
  await criarSessao(u.id, hash);
  redirect('/');
}
