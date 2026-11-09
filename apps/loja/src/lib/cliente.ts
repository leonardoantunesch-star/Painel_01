import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { createHash, timingSafeEqual } from 'crypto';
import { db, clientes } from '@eder/db';
import { eq } from 'drizzle-orm';

// Sessão da área do cliente: cookie assinado, válido por 7 dias.
const COOKIE = 'eder_cliente';
const seg = () => { const s = process.env.CLIENTE_SECRET; if (!s || s.length < 32) throw new Error('CLIENTE_SECRET precisa ter 32+ caracteres'); return new TextEncoder().encode(s); };
export const areaLigada = () => !!process.env.CLIENTE_SECRET && process.env.CLIENTE_SECRET.length >= 32;

export async function entrarCliente(id: number) {
  const t = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(String(id)).setIssuedAt().setExpirationTime('7d').sign(seg());
  (await cookies()).set(COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400 });
}
export async function sairCliente() { (await cookies()).delete(COOKIE); }
export async function clienteAtual() {
  const t = (await cookies()).get(COOKIE)?.value; if (!t || !areaLigada()) return null;
  try { const { payload } = await jwtVerify(t, seg(), { algorithms: ['HS256'] }); const [c] = await db.select().from(clientes).where(eq(clientes.id, Number(payload.sub))); return c ?? null; } catch { return null; }
}
export const hashCodigo = (c: string) => createHash('sha256').update(c + (process.env.CLIENTE_SECRET || '')).digest('hex');
export const iguais = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
export const soDigitos = (t: string) => t.replace(/\D/g, '');
