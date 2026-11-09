import 'server-only';
import type { retrato } from './dados';

type R = Awaited<ReturnType<typeof retrato>>;
const r$ = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Resumo da diretoria por regras (quando a IA não está ligada).
export function resumoPorRegras(d: R) {
  const varS = d.vendas.semanaAnterior ? ((d.vendas.ultimos7dias - d.vendas.semanaAnterior) / d.vendas.semanaAnterior) * 100 : 0;
  const top = d.clientes.problemasMaisRepetidos[0];
  const linhas = [
    'Resumo em uma frase',
    `Vendemos ${r$(d.vendas.ultimos7dias)} na semana (${varS >= 0 ? '+' : ''}${varS.toFixed(0)}% sobre a anterior), o caixa está em ${r$(d.caixa.saldoAtual)} e ${d.cobranca.clientesComAtraso} clientes têm parcelas em atraso.`,
    '', 'Vendas',
    `Semana: ${r$(d.vendas.ultimos7dias)}. Semana anterior: ${r$(d.vendas.semanaAnterior)}. Últimos 30 dias: ${r$(d.vendas.ultimos30dias)}.`,
    '', 'Caixa e previsão',
    `Saldo atual ${r$(d.caixa.saldoAtual)}. No mês: entradas ${r$(d.caixa.entradasMes)}, saídas ${r$(d.caixa.saidasMes)}, resultado ${r$(d.caixa.lucroMes)}.`,
    `Em 90 dias: pessimista ${r$(d.caixa.saldoEm90dias.pessimista)}, provável ${r$(d.caixa.saldoEm90dias.provavel)}, otimista ${r$(d.caixa.saldoEm90dias.otimista)}.` + (d.caixa.alertaPrevisao ? ` Atenção: no cenário ${d.caixa.alertaPrevisao.cenario} o saldo fica negativo.` : ''),
    '', 'Cobrança',
    `${r$(d.cobranca.totalVencido)} vencidos com ${d.cobranca.clientesComAtraso} clientes.` + (d.cobranca.comecandoAAtrasar.length ? ` Começando a atrasar: ${d.cobranca.comecandoAAtrasar.join(', ')}.` : ''),
    '', 'Clientes (o que mais doeu)',
    d.clientes.problemasMaisRepetidos.length ? d.clientes.problemasMaisRepetidos.map((p) => `${p.tema}: ${p.vezes} reclamações de ${p.clientes} clientes`).join('; ') + `. Nota média das avaliações: ${d.clientes.notaMediaAvaliacoes}.` : 'Sem reclamações registradas no período.',
    '', 'Decisões sugeridas',
    top ? `1. Atacar "${top.tema}", o problema que mais se repete.` : '1. Manter o acompanhamento das avaliações.',
    d.cobranca.clientesComAtraso ? `2. Rodar a régua de cobrança com os ${d.cobranca.clientesComAtraso} clientes em atraso, começando pelos de risco alto.` : '2. Seguir a régua de cobrança preventiva.',
    d.clientes.filaUrgente.length ? `3. Responder hoje: ${d.clientes.filaUrgente.map((f) => f.cliente).join(', ')}.` : '3. Sem mensagens urgentes na fila.',
  ];
  return linhas.join('\n');
}

// Assistente do dono por regras: entende perguntas comuns.
export function respostaPorRegras(p: string, d: R) {
  const q = p.toLowerCase();
  if (/vend|faturo|faturei/.test(q) && /hoje/.test(q)) return `Hoje: ${r$(d.vendas.hoje)} em ${d.vendas.pedidosHoje} pedidos.`;
  if (/vend|faturo|faturei/.test(q) && /semana/.test(q)) return `Últimos 7 dias: ${r$(d.vendas.ultimos7dias)} (semana anterior: ${r$(d.vendas.semanaAnterior)}).`;
  if (/vend|faturo|faturei/.test(q) && /m[eê]s|30/.test(q)) return `Últimos 30 dias: ${r$(d.vendas.ultimos30dias)}.`;
  if (/devend|deve|atras|inadimpl/.test(q)) return d.cobranca.devedores.length ? `Com parcelas vencidas: ${d.cobranca.devedores.map((x) => `${x.cliente} (${r$(x.vencido)}, ${x.diasAtraso} dias)`).join('; ')}. Total vencido: ${r$(d.cobranca.totalVencido)}.` : 'Ninguém com parcela vencida.';
  if (/caixa|saldo|dinheiro/.test(q)) return `Saldo atual: ${r$(d.caixa.saldoAtual)}. Em 90 dias, cenário provável: ${r$(d.caixa.saldoEm90dias.provavel)}.`;
  if (/pagar|conta|venc/.test(q)) return d.contasAPagar7dias.length ? `Vencem nos próximos 7 dias: ${d.contasAPagar7dias.map((c) => `${c.descricao} ${r$(c.valor)}`).join('; ')}.` : 'Nenhuma conta a pagar nos próximos 7 dias.';
  if (/reclam|problema|cliente/.test(q)) return d.clientes.problemasMaisRepetidos.length ? `O que mais se repete: ${d.clientes.problemasMaisRepetidos.map((x) => `${x.tema} (${x.vezes})`).join(', ')}.` : 'Sem reclamações no período.';
  return 'Ainda não sei responder isso sem a IA ligada. Tente: "quanto vendi hoje?", "quem está me devendo?", "como está o caixa?" ou "o que os clientes mais reclamam?".';
}
