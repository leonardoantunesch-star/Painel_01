import { clamp, difDias, hoje, media } from './util';
const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

export type ContaReceber = { id: number; clienteId: number | null; valor: number; vencimento: string; pagoEm: string | null };
export type Risco = {
  clienteId: number; score: number; nivel: 'baixo' | 'medio' | 'alto';
  emAberto: number; vencido: number; diasAtrasoAtual: number;
  mediaHistorica: number | null; mediaRecente: number | null; piorando: boolean; motivo: string;
};

// Risco de atraso de cada cliente, a partir do histórico de pagamentos.
// - média histórica: dias de atraso nos pagamentos antigos
// - média recente: dias de atraso nos 3 últimos pagamentos
// - "piorando": pagava em dia (média até 2 dias) e nos últimos pagamentos passou a levar 5 dias ou mais
export function riscoPorCliente(contas: ContaReceber[], ref = hoje()): Risco[] {
  const porCliente = new Map<number, ContaReceber[]>();
  for (const c of contas) if (c.clienteId) porCliente.set(c.clienteId, [...(porCliente.get(c.clienteId) || []), c]);
  const out: Risco[] = [];
  for (const [clienteId, cs] of porCliente) {
    const pagas = cs.filter((c) => c.pagoEm).sort((a, b) => a.pagoEm!.localeCompare(b.pagoEm!));
    const atrasos = pagas.map((c) => Math.max(0, difDias(c.pagoEm!, c.vencimento)));
    const recentes = atrasos.slice(-3), antigos = atrasos.slice(0, -3);
    const mediaRecente = recentes.length ? media(recentes) : null;
    const mediaHistorica = antigos.length ? media(antigos) : null;
    const abertas = cs.filter((c) => !c.pagoEm);
    const vencidas = abertas.filter((c) => c.vencimento < ref);
    const diasAtrasoAtual = vencidas.length ? Math.max(...vencidas.map((c) => difDias(ref, c.vencimento))) : 0;
    const emAberto = abertas.reduce((s, c) => s + c.valor, 0);
    const vencido = vencidas.reduce((s, c) => s + c.valor, 0);
    const piorando = mediaHistorica !== null && mediaRecente !== null && mediaHistorica <= 2 && mediaRecente >= 5;
    const pctAtraso = atrasos.length ? atrasos.filter((a) => a > 3).length / atrasos.length : 0;
    let score = 0;
    score += clamp(diasAtrasoAtual * 1.5, 0, 45);
    if (mediaRecente !== null) score += clamp((mediaRecente - (mediaHistorica ?? 0)) * 2.5, 0, 25);
    score += pctAtraso * 20;
    if (piorando) score += 10;
    score = Math.round(clamp(score, 0, 100));
    const nivel = score >= 55 ? 'alto' : score >= 25 ? 'medio' : 'baixo';
    const antes = mediaHistorica !== null && mediaHistorica < 1 ? 'Pagava em dia' : `Pagava com ${dias(Math.round(mediaHistorica ?? 0))} de atraso em média`;
    let motivo: string;
    if (diasAtrasoAtual > 0 && piorando) motivo = `${antes}, mas os últimos pagamentos vieram com ${dias(Math.round(mediaRecente!))} de atraso e há uma conta vencida há ${dias(diasAtrasoAtual)}.`;
    else if (piorando) motivo = `${antes}, mas os 3 últimos pagamentos levaram ${dias(Math.round(mediaRecente!))} de atraso. Pode começar a atrasar.`;
    else if (diasAtrasoAtual > 0) motivo = `Conta vencida há ${dias(diasAtrasoAtual)}.`;
    else if (pctAtraso > 0.5) motivo = `Atrasa com frequência: ${Math.round(pctAtraso * 100)}% dos pagamentos passaram de 3 dias.`;
    else if (pagas.length === 0) motivo = 'Cliente novo, ainda sem histórico de pagamento.';
    else motivo = 'Paga em dia.';
    out.push({ clienteId, score, nivel, emAberto, vencido, diasAtrasoAtual, mediaHistorica, mediaRecente, piorando, motivo });
  }
  return out.sort((a, b) => b.score - a.score);
}
