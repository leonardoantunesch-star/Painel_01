import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db, usuarios, tentativas } from '@eder/db';
import { and, eq, gt, sql } from 'drizzle-orm';
import { createHash } from 'crypto';

export type Papel = 'dono' | 'financeiro' | 'atendimento';
export const COOKIE = 'eder_sessao_v2';
const DURACAO_H = 1;

export function segredo() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET precisa ter pelo menos 32 caracteres');
  return new TextEncoder().encode(s);
}

// A sessão leva uma "versão" tirada da senha: quando a senha muda, todas as sessões antigas deixam de valer.
const versao = (senhaHash: string) => createHash('sha256').update(senhaHash).digest('hex').slice(0, 16);

export async function criarSessao(id: number, senhaHash: string) {
  const token = await new SignJWT({ v: versao(senhaHash) }).setProtectedHeader({ alg: 'HS256' }).setSubject(String(id)).setIssuedAt().setExpirationTime(`${DURACAO_H}h`).sign(segredo());
  const c = await cookies();
  c.delete('eder_sessao');
  c.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' });
  c.set('eder_entrada_v2', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 30 });
}
export async function encerrarSessao() { const c = await cookies(); c.delete(COOKIE); c.delete('eder_sessao'); c.delete('eder_entrada_v2'); }

// Lê a sessão e confere o usuário no banco a cada pedido (papel e "ativo" sempre atualizados).
export async function usuarioAtual() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, segredo(), { algorithms: ['HS256'] });
    const [r] = await db.select({ id: usuarios.id, nome: usuarios.nome, email: usuarios.email, papel: usuarios.papel, ativo: usuarios.ativo, trocarSenha: usuarios.trocarSenha, senhaHash: usuarios.senhaHash }).from(usuarios).where(eq(usuarios.id, Number(payload.sub)));
    if (!r || !r.ativo || payload.v !== versao(r.senhaHash)) return null;
    const { senhaHash: _, ...u } = r;
    return u;
  } catch { return null; }
}

export const PODE: Record<string, Papel[]> = {
  inicio: ['dono', 'financeiro', 'atendimento'],
  pedidos: ['dono', 'financeiro', 'atendimento'],
  produtos: ['dono'],
  comissoes: ['dono', 'financeiro'],
  importar: ['dono', 'financeiro'],
  caixa: ['dono', 'financeiro'],
  cobranca: ['dono', 'financeiro'],
  central: ['dono', 'atendimento'],
  diretoria: ['dono'],
  compras: ['dono', 'financeiro'],
  metas: ['dono', 'financeiro'],
  analise: ['dono'],
  config: ['dono'],
  loja: ['dono'],
};

export async function exigir(area: keyof typeof PODE) {
  const u = await usuarioAtual();
  if (!u) redirect('/login');
  // Senha provisória (primeiro acesso ou trocada pelo dono): só a tela de trocar senha abre.
  if (u.trocarSenha) redirect('/senha');
  if (!PODE[area].includes(u.papel)) redirect('/?sem-acesso=1');
  return u;
}

// Só para a tela de trocar senha: abre mesmo com a senha provisória.
export async function exigirMesmoProvisoria() {
  const u = await usuarioAtual();
  if (!u) redirect('/login');
  return u;
}

// Limite de tentativas de login: 5 por e-mail e 20 por IP a cada 15 minutos.
async function ipHash() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
  return createHash('sha256').update(ip + (process.env.SESSION_SECRET || '')).digest('hex').slice(0, 24);
}
export async function bloqueado(email: string) {
  const desde = new Date(Date.now() - 15 * 60e3); const ip = await ipHash();
  const [r] = await db.select({ e: sql<number>`count(*) filter (where ${tentativas.chave} = ${'e:' + email})::int`, i: sql<number>`count(*) filter (where ${tentativas.chave} = ${'i:' + ip})::int` }).from(tentativas).where(gt(tentativas.em, desde));
  return r.e >= 5 || r.i >= 20;
}
export async function registrarFalha(email: string) {
  const ip = await ipHash();
  await db.insert(tentativas).values([{ chave: 'e:' + email }, { chave: 'i:' + ip }]);
  await db.delete(tentativas).where(and(sql`${tentativas.em} < now() - interval '1 day'`));
}
