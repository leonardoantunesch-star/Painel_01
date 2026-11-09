'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, lancamentos, contas, reais, hoje } from '@eder/db';
import { and, eq, isNull } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const Lanc = z.object({ tipo: z.enum(['entrada', 'saida']), categoria: z.string().trim().min(1).max(40), descricao: z.string().trim().min(1).max(120), valor: z.string().regex(/^\d{1,9}([.,]\d{1,2})?$/), data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
export async function novoLancamento(_: unknown, fd: FormData) {
  const u = await exigir('caixa');
  const p = Lanc.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Confira os campos: valor (ex.: 150,00), data e descrição.', ok: '', v: Object.fromEntries(fd) as Record<string, string> };
  await db.insert(lancamentos).values({ ...p.data, valor: reais(p.data.valor), criadoPor: u.id });
  revalidatePath('/caixa'); return { erro: '', ok: 'Lançamento registrado.', v: {} as Record<string, string> };
}

const Conta = z.object({ tipo: z.enum(['pagar', 'receber']), descricao: z.string().trim().min(1).max(120), categoria: z.string().trim().min(1).max(40), valor: z.string().regex(/^\d{1,9}([.,]\d{1,2})?$/), vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), clienteId: z.string().optional() });
export async function novaConta(_: unknown, fd: FormData) {
  await exigir('caixa');
  const p = Conta.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Confira os campos da conta.', ok: '', v: Object.fromEntries(fd) as Record<string, string> };
  const cid = p.data.clienteId ? Number(p.data.clienteId) : null;
  await db.insert(contas).values({ tipo: p.data.tipo, descricao: p.data.descricao, categoria: p.data.categoria, valor: reais(p.data.valor), vencimento: p.data.vencimento, clienteId: p.data.tipo === 'receber' && cid ? cid : null, fornecedor: p.data.tipo === 'pagar' ? p.data.descricao : null });
  revalidatePath('/caixa'); return { erro: '', ok: 'Conta cadastrada.', v: {} as Record<string, string> };
}

// Dar baixa: marca a conta como paga e lança no caixa, na mesma operação.
export async function baixar(fd: FormData) {
  const u = await exigir('caixa');
  const id = Number(fd.get('id')); if (!Number.isInteger(id)) return;
  await db.transaction(async (tx) => {
    const [c] = await tx.update(contas).set({ pagoEm: hoje() }).where(and(eq(contas.id, id), isNull(contas.pagoEm))).returning();
    if (c) await tx.insert(lancamentos).values({ tipo: c.tipo === 'receber' ? 'entrada' : 'saida', categoria: c.categoria, descricao: c.descricao, valor: c.valor, data: hoje(), contaId: c.id, criadoPor: u.id });
  });
  revalidatePath('/caixa'); revalidatePath('/cobranca'); revalidatePath('/');
}
