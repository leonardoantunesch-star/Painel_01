'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, comissoes, lancamentos, usuarios, hoje } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';
import { comissoesDoMes } from '@/lib/comissoes';

const Pagar = z.object({ usuarioId: z.coerce.number().int().positive(), mes: z.string().regex(/^\d{4}-\d{2}$/) });
// Registra o pagamento da comissão do mês e lança a saída no caixa. Só uma vez por pessoa e mês.
export async function pagarComissao(fd: FormData) {
  const u = await exigir('comissoes');
  const p = Pagar.safeParse(Object.fromEntries(fd)); if (!p.success) return;
  const linha = (await comissoesDoMes(p.data.mes)).find((x) => x.id === p.data.usuarioId);
  if (!linha || linha.valor <= 0 || linha.pago) return;
  await db.transaction(async (tx) => {
    const [l] = await tx.insert(lancamentos).values({ tipo: 'saida', categoria: 'Comissões', descricao: `Comissão ${linha.nome} · ${p.data.mes}`, valor: linha.valor, data: hoje(), criadoPor: u.id }).returning();
    await tx.insert(comissoes).values({ usuarioId: linha.id, mes: p.data.mes, vendas: linha.vendas, valor: linha.valor, pagoEm: hoje(), lancamentoId: l.id });
  });
  revalidatePath('/comissoes'); revalidatePath('/caixa');
}

export async function definirPercentual(fd: FormData) {
  await exigir('config');
  const id = Number(fd.get('id')); const v = String(fd.get('pct') || '0').replace(',', '.');
  const pct = Math.round(parseFloat(v) * 10);
  if (!Number.isInteger(id) || !Number.isFinite(pct) || pct < 0 || pct > 300) return;
  await db.update(usuarios).set({ comissao: pct }).where(eq(usuarios.id, id));
  revalidatePath('/config'); revalidatePath('/comissoes');
}
