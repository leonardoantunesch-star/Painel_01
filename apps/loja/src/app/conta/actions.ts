'use server';
import { z } from 'zod';
import { randomInt } from 'crypto';
import { redirect } from 'next/navigation';
import { db, clientes, acessos, contas, wa, mp, type mp as MP } from '@eder/db';
import { and, desc, eq, gt, lt, sql } from 'drizzle-orm';
import { telefoneBrasil } from '@/lib/validacao';
import { dentroDoLimite, loja } from '@/lib/dados';
import { areaLigada, clienteAtual, entrarCliente, hashCodigo, iguais, sairCliente, soDigitos } from '@/lib/cliente';

const GENERICO = 'Se o número tiver compras na loja, enviamos um código pelo WhatsApp. Ele vale por 10 minutos.';

async function clientePorTelefone(tel: string) {
  const d = telefoneBrasil(tel);
  if (d.length < 10 || d.length > 11) return null;
  const [c] = await db.select().from(clientes).where(sql`regexp_replace(coalesce(${clientes.telefone}, ''), '\\D', '', 'g') in (${d}, ${'55' + d})`).limit(1);
  return c ?? null;
}

export async function pedirCodigo(_: unknown, fd: FormData): Promise<{ erro: string; aviso: string; telefone: string }> {
  const tel = String(fd.get('telefone') || '').slice(0, 20);
  if (!areaLigada() || !wa.waModeloCodigo()) return { erro: 'A área do cliente ainda não está disponível. Fale com a loja pelo WhatsApp.', aviso: '', telefone: '' };
  if (!telefoneBrasil(tel)) return { erro: 'Escreva o WhatsApp com DDD, por exemplo 37 99999-9999.', aviso: '', telefone: tel };
  if (!(await dentroDoLimite('codigo', 5, 15))) return { erro: 'Muitos pedidos de código. Tente de novo em 15 minutos.', aviso: '', telefone: tel };
  const c = await clientePorTelefone(tel);
  if (c && c.telefone) {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(acessos).where(and(eq(acessos.clienteId, c.id), gt(acessos.criadoEm, new Date(Date.now() - 15 * 60e3))));
    if (n < 3) {
      const codigo = String(randomInt(0, 1e6)).padStart(6, '0');
      await db.insert(acessos).values({ clienteId: c.id, codigoHash: hashCodigo(codigo), expira: new Date(Date.now() + 10 * 60e3) });
      await wa.enviarCodigo(c.telefone, codigo).catch((e) => console.error('Código WhatsApp:', e.message));
    }
  }
  return { erro: '', aviso: GENERICO, telefone: tel };
}

export async function confirmarCodigo(_: unknown, fd: FormData): Promise<{ erro: string; aviso: string; telefone: string }> {
  const tel = String(fd.get('telefone') || '').slice(0, 20), cod = soDigitos(String(fd.get('codigo') || '').slice(0, 20));
  const ruim = { erro: 'Código errado ou vencido. Peça um novo código.', aviso: GENERICO, telefone: tel };
  if (cod.length !== 6) return { ...ruim, erro: 'O código tem 6 números.' };
  if (!telefoneBrasil(tel) || !(await dentroDoLimite('confirmar-codigo', 20, 15))) return ruim;
  const c = await clientePorTelefone(tel); if (!c) return ruim;
  const [a] = await db.select().from(acessos).where(and(eq(acessos.clienteId, c.id), eq(acessos.usado, false), gt(acessos.expira, new Date()))).orderBy(desc(acessos.criadoEm)).limit(1);
  if (!a || a.tentativas >= 5) return ruim;
  const valido = iguais(a.codigoHash, hashCodigo(cod));
  const [tentativa] = await db.update(acessos)
    .set({ usado: valido, tentativas: sql`${acessos.tentativas} + 1` })
    .where(and(eq(acessos.id, a.id), eq(acessos.usado, false), lt(acessos.tentativas, 5), gt(acessos.expira, new Date())))
    .returning({ id: acessos.id });
  if (!valido || !tentativa) return ruim;
  await entrarCliente(c.id);
  redirect('/conta/painel');
}

export async function sair() { await sairCliente(); redirect('/conta'); }

// Pix de uma parcela do crediário, gerado pelo próprio cliente.
export async function pagarParcela(contaId: number, email: string): Promise<{ erro?: string; pix?: MP.Pix }> {
  const c = await clienteAtual(); if (!c) return { erro: 'Entre de novo na sua conta.' };
  if (!mp.pixLigado()) return { erro: 'O Pix online ainda não está disponível. Fale com a loja.' };
  const em = z.string().trim().email().max(120).safeParse(c.email || email || '');
  if (!em.success) return { erro: 'Escreva um e-mail válido para o comprovante do Pix.' };
  const [conta] = await db.select().from(contas).where(and(eq(contas.id, z.number().int().parse(contaId)), eq(contas.clienteId, c.id), eq(contas.tipo, 'receber')));
  if (!conta || conta.pagoEm) return { erro: 'Parcela não encontrada ou já paga.' };
  if (conta.pix && new Date(conta.pix.expira).getTime() > Date.now() + 60e3) return { pix: conta.pix };
  try {
    const pix = await mp.criarPix(`PC${conta.id}`, conta.valor, em.data, `${conta.descricao} · ${(await loja()).nome}`);
    await db.update(contas).set({ pix }).where(eq(contas.id, conta.id));
    if (!c.email) await db.update(clientes).set({ email: em.data }).where(eq(clientes.id, c.id));
    return { pix };
  } catch { return { erro: 'Não conseguimos gerar o Pix agora. Tente de novo em alguns minutos.' }; }
}

export async function salvarEmail(_: unknown, fd: FormData): Promise<{ erro: string }> {
  const c = await clienteAtual(); if (!c) return { erro: 'Entre de novo na sua conta.' };
  const em = z.string().trim().email().max(120).safeParse(fd.get('email'));
  if (!em.success) return { erro: 'Escreva um e-mail válido.' };
  await db.update(clientes).set({ email: em.data }).where(eq(clientes.id, c.id));
  redirect('/conta/painel');
}
