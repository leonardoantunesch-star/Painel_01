'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, fornecedores, compras, produtos, contas, lancamentos, hoje, custoMedio, parcelasCompra, reais } from '@eder/db';
import { eq, sql } from 'drizzle-orm';
import { exigir } from '@/lib/auth';

const Forn = z.object({
  id: z.coerce.number().int().positive().optional(),
  nome: z.string().trim().min(2, 'Informe o nome do fornecedor.').max(80),
  contato: z.string().trim().max(80).optional(),
  whatsapp: z.string().trim().max(20).optional(),
  prazoDias: z.coerce.number().int().min(0).max(180),
  obs: z.string().trim().max(300).optional(),
});
export type EstadoForn = { erro?: string; ok?: string; v?: Record<string, string> };

export async function salvarFornecedor(_: EstadoForn, fd: FormData): Promise<EstadoForn> {
  await exigir('compras');
  const v = Object.fromEntries([...fd].filter(([k]) => !k.startsWith('$')).map(([k, x]) => [k, String(x)]));
  const p = Forn.safeParse({ ...v, id: v.id || undefined });
  if (!p.success) return { erro: p.error.issues[0].message, v };
  const dados = { nome: p.data.nome, contato: p.data.contato || null, whatsapp: p.data.whatsapp?.replace(/\D/g, '') || null, prazoDias: p.data.prazoDias, obs: p.data.obs || null };
  if (p.data.id) await db.update(fornecedores).set(dados).where(eq(fornecedores.id, p.data.id));
  else await db.insert(fornecedores).values(dados);
  revalidatePath('/compras');
  return { ok: p.data.id ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado.' };
}

const Item = z.object({ produtoId: z.number().int().positive(), tamanho: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,4}$/, 'Tamanho: use até 4 letras ou números (P, M, GG, 38...).'), qtd: z.number().int().min(1).max(999), custo: z.string().trim().regex(/^\d{1,6}([.,]\d{1,2})?$/, 'Custo: use o formato 49,90.') });
const Compra = z.object({
  fornecedorId: z.number().int().positive('Escolha o fornecedor.'),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nota: z.string().trim().max(40).optional(),
  pagamento: z.enum(['prazo', 'pago']),
  parcelas: z.number().int().min(1).max(12),
  itens: z.array(Item).min(1).max(60),
});

// Registra a compra: soma no estoque, recalcula o custo médio de cada produto e cria as contas a pagar
// (ou lança a saída no caixa, se já foi paga).
export async function registrarCompra(input: unknown): Promise<{ erro?: string; ok?: string }> {
  const u = await exigir('compras');
  const p = Compra.safeParse(input);
  if (!p.success) return { erro: p.error.issues[0].message };
  const d = p.data;
  if (d.data > hoje()) return { erro: 'A data da compra não pode ser no futuro.' };
  const itens = d.itens.map((i) => ({ ...i, custoC: reais(i.custo) }));
  if (itens.some((i) => !(i.custoC > 0))) return { erro: 'Informe o custo de cada peça.' };
  const [f] = await db.select().from(fornecedores).where(eq(fornecedores.id, d.fornecedorId));
  if (!f) return { erro: 'Fornecedor não encontrado.' };
  const total = itens.reduce((s, i) => s + i.custoC * i.qtd, 0);
  await db.transaction(async (tx) => {
    const salvos: { produtoId: number; nome: string; tamanho: string; qtd: number; custo: number }[] = [];
    for (const i of itens) {
      const [pr] = await tx.select().from(produtos).where(eq(produtos.id, i.produtoId)).for('update');
      if (!pr) continue;
      const est = Object.values(pr.estoque).reduce((s, n) => s + Math.max(0, n), 0);
      const novo = custoMedio(est, pr.custo, i.qtd, i.custoC);
      await tx.update(produtos).set({ custo: novo, estoque: sql`jsonb_set(${produtos.estoque}, ${'{' + i.tamanho + '}'}::text[], to_jsonb(coalesce((${produtos.estoque}->>${i.tamanho})::int, 0) + ${i.qtd}))` }).where(eq(produtos.id, pr.id));
      salvos.push({ produtoId: pr.id, nome: pr.nome, tamanho: i.tamanho, qtd: i.qtd, custo: i.custoC });
    }
    const [c] = await tx.insert(compras).values({ fornecedorId: f.id, data: d.data, nota: d.nota || null, itens: salvos, total, parcelas: d.pagamento === 'pago' ? 1 : d.parcelas, criadoPor: u.id }).returning();
    const desc = `Compra ${f.nome}${d.nota ? ' · NF ' + d.nota : ''}`;
    if (d.pagamento === 'pago') {
      await tx.insert(lancamentos).values({ tipo: 'saida', categoria: 'Mercadoria', descricao: desc, valor: total, data: d.data, criadoPor: u.id });
    } else {
      const ps = parcelasCompra(total, d.parcelas, d.data, f.prazoDias);
      await tx.insert(contas).values(ps.map((x, k) => ({ tipo: 'pagar' as const, fornecedor: f.nome, descricao: d.parcelas > 1 ? `${desc} · parcela ${k + 1}/${d.parcelas}` : desc, categoria: 'Mercadoria', valor: x.valor, vencimento: x.vencimento, compraId: c.id })));
    }
  });
  revalidatePath('/compras'); revalidatePath('/produtos'); revalidatePath('/caixa'); revalidatePath('/analise');
  return { ok: d.pagamento === 'pago' ? 'Compra registrada e saída lançada no caixa.' : `Compra registrada. ${d.parcelas === 1 ? 'A conta a pagar' : `As ${d.parcelas} parcelas`} já aparece${d.parcelas === 1 ? '' : 'm'} no caixa.` };
}
