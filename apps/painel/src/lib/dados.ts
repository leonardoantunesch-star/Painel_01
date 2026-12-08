import 'server-only';
import { db, config, contas, lancamentos, pedidos, clientes, mensagens, riscoPorCliente, preverCaixa, urgencia, hoje, addDias, difDias, mesDe, media, produtos, entradasEstoque, type Analise } from '@eder/db';
import { and, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { analisar } from './ia';

export type Loja = { nome: string; whatsapp: string; pix: string; email: string; cidade: string; instagram: string };
export async function loja(): Promise<Loja> {
  const [c] = await db.select().from(config).where(eq(config.chave, 'loja'));
  return { nome: 'Eder Modas', whatsapp: '', pix: '', email: '', cidade: '', instagram: '', ...(c?.valor as object) };
}

const soma = (xs: { valor: number }[]) => xs.reduce((s, x) => s + x.valor, 0);

export async function nomesClientes() {
  const cs = await db.select({ id: clientes.id, nome: clientes.nome, telefone: clientes.telefone, email: clientes.email }).from(clientes);
  return new Map(cs.map((c) => [c.id, c]));
}

export async function base() {
  const [ls, cs] = await Promise.all([db.select().from(lancamentos), db.select().from(contas)]);
  const receber = cs.filter((c) => c.tipo === 'receber');
  const riscos = riscoPorCliente(receber);
  const previsao = preverCaixa(ls, cs.filter((c) => !c.pagoEm), riscos);
  return { ls, cs, receber, riscos, previsao };
}

export function porMes(ls: { tipo: string; valor: number; data: string }[], meses = 6) {
  const H = hoje(); const out: { mes: string; entradas: number; saidas: number }[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const m = mesDe(addDias(H.slice(0, 8) + '15', -30 * i));
    const doMes = ls.filter((l) => mesDe(l.data) === m);
    out.push({ mes: m, entradas: soma(doMes.filter((l) => l.tipo === 'entrada')), saidas: soma(doMes.filter((l) => l.tipo === 'saida')) });
  }
  return out;
}

// Analisa (com IA ou regras) as mensagens que ainda não foram lidas, poucas por vez.
export async function analisarPendentes(limite = 8) {
  const pend = await db.select({ id: mensagens.id, texto: mensagens.texto }).from(mensagens).where(isNull(mensagens.analise)).limit(limite);
  for (const m of pend) await db.update(mensagens).set({ analise: await analisar(m.texto) }).where(eq(mensagens.id, m.id));
  return pend.length;
}

export async function gastoPorCliente() {
  const r = await db.select({ id: pedidos.clienteId, total: sql<number>`sum(${pedidos.total})::int` }).from(pedidos).where(sql`${pedidos.clienteId} is not null and ${pedidos.status} <> 'cancelado'`).groupBy(pedidos.clienteId);
  const m = new Map(r.map((x) => [x.id!, x.total])); return { mapa: m, medio: media([...m.values()]) };
}

export async function fila(limite = 50) {
  await analisarPendentes();
  const [ms, g] = await Promise.all([db.select().from(mensagens).where(eq(mensagens.status, 'nova')), gastoPorCliente()]);
  return ms.map((m) => ({ m, u: urgencia(m, m.clienteId ? g.mapa.get(m.clienteId) ?? 0 : 0, g.medio) })).sort((a, b) => b.u.score - a.u.score).slice(0, limite);
}

// Problemas agrupados por assunto: ocorrências, clientes atingidos, nota média, evolução mês a mês.
export async function temas(meses = 6) {
  await analisarPendentes(20);
  const ms = await db.select().from(mensagens).where(gte(mensagens.recebidaEm, new Date(Date.now() - meses * 31 * 864e5)));
  const notas = ms.filter((m) => m.nota !== null).map((m) => m.nota!);
  const notaGeral = media(notas);
  const mapa = new Map<string, { ocorrencias: number; clientes: Set<number | string>; notas: number[]; porMes: Record<string, number>; exemplos: string[]; positivos: number }>();
  for (const m of ms) {
    const ym = m.recebidaEm.toISOString().slice(0, 7);
    for (const o of (m.analise as Analise | null)?.observacoes ?? []) {
      const t = mapa.get(o.tema) ?? { ocorrencias: 0, clientes: new Set(), notas: [], porMes: {}, exemplos: [], positivos: 0 };
      if (o.tipo === 'positivo') { t.positivos++; mapa.set(o.tema, t); continue; }
      t.ocorrencias++; t.clientes.add(m.clienteId ?? m.autorNome); t.porMes[ym] = (t.porMes[ym] || 0) + 1;
      if (m.nota !== null) t.notas.push(m.nota);
      if (t.exemplos.length < 3) t.exemplos.push(o.trecho);
      mapa.set(o.tema, t);
    }
  }
  const lista = [...mapa.entries()].map(([tema, t]) => ({ tema, ocorrencias: t.ocorrencias, positivos: t.positivos, clientes: t.clientes.size, notaMedia: t.notas.length ? media(t.notas) : null, avaliacoes: t.notas.length, porMes: t.porMes, exemplos: t.exemplos }))
    .filter((t) => t.ocorrencias > 0).sort((a, b) => b.ocorrencias - a.ocorrencias);
  // Atraso médio das entregas (pedidos entregues depois do prazo), por mês
  const ent = await db.select({ prazo: pedidos.prazoEntrega, entregue: pedidos.entregueEm }).from(pedidos).where(sql`${pedidos.prazoEntrega} is not null and ${pedidos.entregueEm} is not null`);
  const atrasos: Record<string, number[]> = {};
  for (const e of ent) { const ym = e.prazo!.slice(0, 7); (atrasos[ym] ||= []).push(Math.max(0, difDias(e.entregue!, e.prazo!))); }
  const entregas = Object.entries(atrasos).sort().slice(-meses).map(([mes, xs]) => ({ mes, atrasoMedio: media(xs), atrasadas: xs.filter((x) => x > 0).length, total: xs.length }));
  return { lista, notaGeral, totalAvaliacoes: notas.length, entregas };
}

export async function vendas(desdeDias: number, ateDias = 0) {
  const ini = addDias(hoje(), -desdeDias), fim = addDias(hoje(), -ateDias + (ateDias === 0 ? 1 : 0));
  const [r] = await db.select({ total: sql<number>`coalesce(sum(${pedidos.total}),0)::int`, n: sql<number>`count(*)::int` }).from(pedidos)
    .where(sql`${pedidos.status} <> 'cancelado' and (${pedidos.criadoEm} at time zone 'America/Sao_Paulo')::date >= ${ini} and (${pedidos.criadoEm} at time zone 'America/Sao_Paulo')::date < ${fim}`);
  return r;
}

// Números compactos para a IA (resumo da diretoria e assistente do dono). Sem telefone, e-mail ou endereço.
export async function retrato() {
  const { cs, riscos, previsao, ls } = await base();
  const nomes = await nomesClientes(); const H = hoje();
  const [hojeV, semana, semanaAnt, mes] = await Promise.all([vendas(0), vendas(6), vendas(13, 6), vendas(29)]);
  const t = await temas(2); const f = await fila(5);
  const vencidas = cs.filter((c) => c.tipo === 'receber' && !c.pagoEm && c.vencimento < H);
  const devedores = riscos.filter((r) => r.vencido > 0).slice(0, 8).map((r) => ({ cliente: nomes.get(r.clienteId)?.nome, vencido: r.vencido / 100, diasAtraso: r.diasAtrasoAtual, risco: r.nivel }));
  const pagarSemana = cs.filter((c) => c.tipo === 'pagar' && !c.pagoEm && c.vencimento >= H && c.vencimento < addDias(H, 7));
  const m = porMes(ls, 2);
  return {
    data: H,
    vendas: { hoje: hojeV.total / 100, pedidosHoje: hojeV.n, ultimos7dias: semana.total / 100, semanaAnterior: semanaAnt.total / 100, ultimos30dias: mes.total / 100 },
    caixa: { saldoAtual: previsao.saldoAtual / 100, entradasMes: m[1].entradas / 100, saidasMes: m[1].saidas / 100, lucroMes: (m[1].entradas - m[1].saidas) / 100, alertaPrevisao: previsao.alerta, saldoEm90dias: { pessimista: previsao.pontos.at(-1)!.pessimista / 100, provavel: previsao.pontos.at(-1)!.base / 100, otimista: previsao.pontos.at(-1)!.otimista / 100 } },
    contasAPagar7dias: pagarSemana.map((c) => ({ descricao: c.descricao, valor: c.valor / 100, vencimento: c.vencimento })),
    cobranca: { totalVencido: vencidas.reduce((s, c) => s + c.valor, 0) / 100, clientesComAtraso: new Set(vencidas.map((c) => c.clienteId)).size, devedores, comecandoAAtrasar: riscos.filter((r) => r.piorando).map((r) => nomes.get(r.clienteId)?.nome) },
    clientes: { problemasMaisRepetidos: t.lista.slice(0, 4).map((x) => ({ tema: x.tema, vezes: x.ocorrencias, clientes: x.clientes })), notaMediaAvaliacoes: Number(t.notaGeral.toFixed(1)), filaUrgente: f.slice(0, 3).map((x) => ({ cliente: x.m.autorNome, motivo: x.u.motivo })) },
  };
}

// Números da operação para a visão geral: pedidos por situação, vendas por semana, canais,
// mais vendidos, estoque acabando e os últimos pedidos. Tudo em centavos.
export async function operacao() {
  const [porStatus, semanas, canais, top, ticket, prods, ultimos, novas] = await Promise.all([
    db.select({ status: pedidos.status, n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${pedidos.total}),0)::int` }).from(pedidos)
      .where(sql`${pedidos.status} in ('aguardando','pago','enviado') or ${pedidos.criadoEm} > now() - interval '30 days'`).groupBy(pedidos.status),
    db.execute<{ semana: string; total: number; n: number }>(sql`
      select to_char(date_trunc('week', (${pedidos.criadoEm} at time zone 'America/Sao_Paulo')), 'YYYY-MM-DD') as semana,
             coalesce(sum(${pedidos.total}),0)::int as total, count(*)::int as n
      from ${pedidos} where ${pedidos.status} <> 'cancelado' and ${pedidos.criadoEm} > date_trunc('week', now() at time zone 'America/Sao_Paulo') - interval '7 weeks'
      group by 1 order by 1`),
    db.select({ canal: pedidos.canal, n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${pedidos.total}),0)::int` }).from(pedidos)
      .where(sql`${pedidos.status} <> 'cancelado' and ${pedidos.criadoEm} > now() - interval '30 days'`).groupBy(pedidos.canal),
    db.execute<{ nome: string; q: number; total: number }>(sql`
      select i->>'nome' as nome, sum((i->>'qtd')::int)::int as q, sum((i->>'qtd')::int * (i->>'preco')::int)::int as total
      from ${pedidos}, jsonb_array_elements(${pedidos.itens}) i
      where ${pedidos.status} <> 'cancelado' and ${pedidos.criadoEm} > now() - interval '30 days'
      group by 1 order by 2 desc limit 5`),
    db.select({ n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${pedidos.total}),0)::int` }).from(pedidos)
      .where(sql`${pedidos.status} <> 'cancelado' and ${pedidos.criadoEm} > now() - interval '30 days'`),
    db.select({ id: produtos.id, nome: produtos.nome, estoque: produtos.estoque, minimo: produtos.estoqueMinimo }).from(produtos).where(eq(produtos.ativo, true)),
    db.select({ id: pedidos.id, codigo: pedidos.codigo, canal: pedidos.canal, total: pedidos.total, status: pedidos.status, criadoEm: pedidos.criadoEm }).from(pedidos).orderBy(desc(pedidos.criadoEm)).limit(6),
    db.select({ n: sql<number>`count(*)::int` }).from(mensagens).where(eq(mensagens.status, 'nova')),
  ]);
  const st = (s: string) => porStatus.find((r) => r.status === s) ?? { n: 0, total: 0 };
  // Oito semanas, com zero nas que não tiveram venda.
  const mapa = new Map([...semanas].map((s) => [s.semana, s]));
  const seg = new Date(hoje() + 'T12:00:00'); seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const vendasSemana = Array.from({ length: 8 }, (_, i) => { const d = new Date(seg); d.setDate(d.getDate() - 7 * (7 - i)); const k = d.toISOString().slice(0, 10); const x = mapa.get(k); return { semana: k, total: Number(x?.total ?? 0), n: Number(x?.n ?? 0) }; });
  const estoque = prods.map((p) => { const e = entradasEstoque(p.estoque); return { id: p.id, nome: p.nome, total: e.reduce((s, [, n]) => s + n, 0), baixos: e.filter(([, n]) => n <= p.minimo) }; });
  return {
    aguardando: st('aguardando'), separar: st('pago'), enviados: st('enviado'),
    andamento30: (['aguardando', 'pago', 'enviado', 'entregue', 'cancelado'] as const).map((s) => ({ status: s, n: st(s).n })),
    vendasSemana, canais: canais.sort((a, b) => b.total - a.total),
    maisVendidos: [...top].map((t) => ({ nome: t.nome, q: Number(t.q), total: Number(t.total) })),
    ticket: ticket[0].n ? Math.round(ticket[0].total / ticket[0].n) : 0, pedidos30: ticket[0].n,
    semEstoque: estoque.filter((p) => p.total <= 0),
    acabando: estoque.filter((p) => p.total > 0 && p.baixos.length > 0).slice(0, 6),
    ultimos, mensagensNovas: novas[0].n,
  };
}
