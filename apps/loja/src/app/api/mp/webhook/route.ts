import { db, pedidos, lancamentos, contas, hoje } from '@eder/db';
import { and, eq, isNull } from 'drizzle-orm';
import { assinaturaValida } from '@/lib/mp';
import { consultarPagamento } from '@/lib/pagamento';

// Aviso do Mercado Pago. Nunca confia no conteúdo do aviso: confere a assinatura e consulta o pagamento na API.
export async function POST(req: Request) {
  const url = new URL(req.url);
  let corpo: any = {}; try { corpo = await req.json(); } catch {}
  const dataId = String(url.searchParams.get('data.id') ?? corpo?.data?.id ?? '');
  const tipo = url.searchParams.get('type') ?? corpo?.type;
  if (!dataId || !assinaturaValida(req.headers.get('x-signature'), req.headers.get('x-request-id'), dataId)) return new Response('assinatura inválida', { status: 401 });
  if (tipo !== 'payment') return new Response('ok');
  const pg = await consultarPagamento(dataId);
  if (!pg || pg.status !== 'approved' || pg.moeda !== 'BRL') return new Response('ok');
  const parcela = pg.referencia.match(/^PC(\d+)$/);
  if (parcela) {
    await db.transaction(async (tx) => {
      const [c] = await tx.select().from(contas).where(and(eq(contas.id, Number(parcela[1])), isNull(contas.pagoEm)));
      if (!c || c.valor !== pg.valor || c.pix?.pagamentoId !== dataId) return;
      const ok = await tx.update(contas).set({ pagoEm: hoje() }).where(and(eq(contas.id, c.id), isNull(contas.pagoEm))).returning({ id: contas.id });
      if (ok.length) await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: c.categoria, descricao: `${c.descricao} (Pix pela área do cliente)`, valor: c.valor, data: hoje(), contaId: c.id });
    });
    return new Response('ok');
  }
  if (!/^EM\d+$/.test(pg.referencia)) return new Response('ok');
  await db.transaction(async (tx) => {
    const [p] = await tx.select().from(pedidos).where(and(eq(pedidos.codigo, pg.referencia), eq(pedidos.status, 'aguardando')));
    if (!p || p.total !== pg.valor) return;
    if (p.checkout) {
      if (p.checkout.chave !== pg.chave) return;
      if (p.pagamento === 'pix' ? pg.metodo !== 'pix' : !['credit_card','debit_card','prepaid_card'].includes(pg.tipo)) return;
    } else if (p.pix?.pagamentoId !== dataId) return;
    const confirmado = await tx.update(pedidos).set({ status: 'pago', pagoEm: new Date() }).where(and(eq(pedidos.id, p.id), eq(pedidos.status, 'aguardando'))).returning({ id: pedidos.id });
    if (confirmado.length) await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: 'Vendas', descricao: `Pedido ${p.codigo} (${p.pagamento} Mercado Pago)`, valor: p.total, data: hoje(), pedidoId: p.id });
  });
  return new Response('ok');
}
