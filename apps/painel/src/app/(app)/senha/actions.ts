'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { db, usuarios } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

export async function trocar(_: unknown, fd: FormData): Promise<{ erro: string }> {
  const u = await exigir('inicio');
  const atual = String(fd.get('atual') || ''), nova = String(fd.get('nova') || ''), conf = String(fd.get('conf') || '');
  const [r] = await db.select().from(usuarios).where(eq(usuarios.id, u.id));
  if (!(await bcrypt.compare(atual, r.senhaHash))) return { erro: 'A senha atual não confere.' };
  if (nova.length < 10 || nova.length > 200) return { erro: 'A nova senha precisa ter de 10 a 200 caracteres.' };
  if (nova !== conf) return { erro: 'A confirmação não é igual à nova senha.' };
  if (nova === atual) return { erro: 'A nova senha precisa ser diferente da atual.' };
  await db.update(usuarios).set({ senhaHash: await bcrypt.hash(nova, 11), trocarSenha: false }).where(eq(usuarios.id, u.id));
  redirect('/');
}
