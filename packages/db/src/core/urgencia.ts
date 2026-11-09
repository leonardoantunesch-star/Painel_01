import type { Analise } from '../schema';
import { clamp } from './util';

export type ItemFila = { id: number; score: number; motivo: string };

// Quem precisa de resposta primeiro, pelo risco de perder o cliente.
// Soma: tom da mensagem, quantidade de problemas, horas sem resposta, se é público (avaliação),
// nota baixa, se o cliente já comprou bastante e se fala em Procon, Reclame Aqui ou "nunca mais".
export function urgencia(m: { id: number; canal: string; texto: string; nota: number | null; recebidaEm: Date; analise: Analise | null }, gastoCliente: number, gastoMedio: number, agora = new Date()): ItemFila {
  const a = m.analise; const fatores: [number, string][] = [];
  const tomPeso = { furioso: 40, confuso: 15, neutro: 8, elogio: 0 }[a?.tom ?? 'neutro'];
  if (a?.tom === 'furioso') fatores.push([tomPeso, 'cliente irritado']); else if (a?.tom === 'confuso') fatores.push([tomPeso, 'cliente com dúvida']); else fatores.push([tomPeso, '']);
  const negs = a?.observacoes.filter((o) => o.tipo === 'negativo') ?? [];
  if (negs.length) fatores.push([Math.min(24, negs.length * 8), `${negs.length === 1 ? '1 problema' : negs.length + ' problemas'} (${[...new Set(negs.map((n) => n.tema.toLowerCase()))].join(', ')})`]);
  const horas = (agora.getTime() - m.recebidaEm.getTime()) / 36e5;
  if (horas >= 2) fatores.push([Math.min(20, horas / 3), `${horas >= 48 ? Math.round(horas / 24) + ' dias' : Math.round(horas) + ' h'} sem resposta`]);
  if (m.canal === 'avaliacao') fatores.push([10, 'avaliação pública']);
  if (m.nota !== null && m.nota <= 2) fatores.push([10, `nota ${m.nota}`]);
  if (gastoMedio > 0 && gastoCliente > gastoMedio * 1.5) fatores.push([10, 'cliente que compra bastante']);
  if (/procon|reclame aqui|nunca mais|cancelar|meu dinheiro de volta/i.test(m.texto)) fatores.push([15, 'fala em desistir ou reclamar fora']);
  const score = Math.round(clamp(fatores.reduce((s, f) => s + f[0], 0), 0, 100));
  const partes = fatores.filter((f) => f[1]).sort((x, y) => y[0] - x[0]).slice(0, 3).map((f) => f[1]);
  const motivo = partes.length ? (partes.join(', ') + '.').replace(/^./, (c) => c.toUpperCase()) : 'Sem sinal de risco.';
  return { id: m.id, score, motivo };
}
