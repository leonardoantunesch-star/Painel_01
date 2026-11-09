import { addDias, hoje, quantil, media } from './util';
import type { Risco } from './risco';

export type Lanc = { tipo: 'entrada' | 'saida'; valor: number; data: string; contaId: number | null };
export type ContaAberta = { tipo: 'pagar' | 'receber'; clienteId: number | null; valor: number; vencimento: string };
export type Ponto = { semana: string; base: number; otimista: number; pessimista: number };
export type Previsao = { saldoAtual: number; pontos: Ponto[]; alerta: { cenario: string; semana: string; saldo: number } | null; premissas: string[] };

// Previsão do caixa semana a semana.
// Vendas do dia a dia: média, quantil alto (otimista) e quantil baixo (pessimista) das últimas 12 semanas.
// Gastos do dia a dia (fora das contas cadastradas): média das últimas 12 semanas.
// Contas a pagar: entram na data de vencimento nos três cenários.
// Contas a receber: otimista = tudo em dia; base = com o atraso médio do cliente e chance de pagar conforme o risco;
// pessimista = 15 dias depois, só clientes de risco baixo ou médio, com peso pelo risco.
export function preverCaixa(lancs: Lanc[], abertas: ContaAberta[], riscos: Risco[], semanas = 13, ref = hoje()): Previsao {
  const saldoAtual = lancs.reduce((s, l) => s + (l.tipo === 'entrada' ? l.valor : -l.valor), 0);
  const inicio = addDias(ref, -84);
  const semVenda: number[] = Array(12).fill(0), semGasto: number[] = Array(12).fill(0);
  for (const l of lancs) {
    if (l.data < inicio || l.data >= ref || l.contaId) continue;
    const i = Math.floor((new Date(l.data).getTime() - new Date(inicio).getTime()) / (7 * 864e5));
    if (i < 0 || i > 11) continue;
    if (l.tipo === 'entrada') semVenda[i] += l.valor; else semGasto[i] += l.valor;
  }
  const venda = { base: media(semVenda), otimista: quantil(semVenda, 0.75), pessimista: quantil(semVenda, 0.25) };
  const gasto = media(semGasto);
  const riscoDe = new Map(riscos.map((r) => [r.clienteId, r]));
  const pts: Ponto[] = []; let s = { base: saldoAtual, otimista: saldoAtual, pessimista: saldoAtual };
  for (let w = 0; w < semanas; w++) {
    const ini = addDias(ref, w * 7), fim = addDias(ref, w * 7 + 7);
    const dentro = (d: string) => d >= ini && d < fim;
    for (const k of ['base', 'otimista', 'pessimista'] as const) s[k] += venda[k] - gasto;
    for (const c of abertas) {
      if (c.tipo === 'pagar') { const d = c.vencimento < ref ? ref : c.vencimento; if (dentro(d)) { s.base -= c.valor; s.otimista -= c.valor; s.pessimista -= c.valor; } continue; }
      const r = c.clienteId ? riscoDe.get(c.clienteId) : undefined;
      const atraso = Math.round(r?.mediaRecente ?? r?.mediaHistorica ?? 0);
      const venc = c.vencimento < ref ? ref : c.vencimento;
      if (dentro(venc)) s.otimista += c.valor;
      if (dentro(addDias(venc, atraso))) s.base += c.valor * (1 - (r?.score ?? 0) / 200);
      if (r?.nivel !== 'alto' && dentro(addDias(venc, Math.max(atraso, 15)))) s.pessimista += c.valor * (1 - (r?.score ?? 0) / 100);
    }
    pts.push({ semana: ini, base: Math.round(s.base), otimista: Math.round(s.otimista), pessimista: Math.round(s.pessimista) });
  }
  let alerta: Previsao['alerta'] = null;
  for (const k of ['base', 'pessimista'] as const) {
    const p = pts.find((x) => x[k] < 0);
    if (p) { alerta = { cenario: k === 'base' ? 'provável' : 'pessimista', semana: p.semana, saldo: p[k] }; break; }
  }
  const premissas = [
    `Vendas por semana: ${(venda.base / 100).toFixed(0)} reais em média (otimista ${(venda.otimista / 100).toFixed(0)}, pessimista ${(venda.pessimista / 100).toFixed(0)}), pelas últimas 12 semanas.`,
    `Gastos do dia a dia fora das contas cadastradas: ${(gasto / 100).toFixed(0)} reais por semana.`,
    'Contas a pagar entram na data de vencimento. Contas a receber seguem o atraso médio e o risco de cada cliente.',
  ];
  return { saldoAtual, pontos: pts, alerta, premissas };
}
