'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, metas, reais } from '@eder/db';
import { exigir } from '@/lib/auth';

const Meta = z.object({ mes: z.string().regex(/^\d{4}-\d{2}$/), usuarioId: z.coerce.number().int().min(0), valor: z.string().max(20) });
// Só o dono define metas; o financeiro acompanha.
export async function definirMeta(fd: FormData) {
  const u = await exigir('metas'); if (u.papel !== 'dono') return;
  const p = Meta.safeParse(Object.fromEntries(fd)); if (!p.success) return;
  const v = p.data.valor.trim() ? reais(p.data.valor) : 0;
  if (!Number.isFinite(v) || v < 0 || v > 1e10) return;
  await db.insert(metas).values({ mes: p.data.mes, usuarioId: p.data.usuarioId, valor: v }).onConflictDoUpdate({ target: [metas.mes, metas.usuarioId], set: { valor: v } });
  revalidatePath('/metas');
}
