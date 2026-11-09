import { brl, dataBR, difDias, hoje } from './util';

export type Etapa = { id: string; nome: string; de: number; ate: number; tom: string };

// Régua de cobrança: cada faixa de dias tem um tom diferente.
// Sem ameaças, sem exposição e sem constrangimento (Código de Defesa do Consumidor, art. 42).
export const ETAPAS: Etapa[] = [
  { id: 'antes', nome: 'Vence em breve', de: -3, ate: 0, tom: 'lembrete gentil, antes de vencer' },
  { id: 'd1', nome: '1 a 3 dias', de: 1, ate: 3, tom: 'leve, como quem lembra de um esquecimento' },
  { id: 'd4', nome: '4 a 10 dias', de: 4, ate: 10, tom: 'cordial e direto, com a forma de pagamento à mão' },
  { id: 'd11', nome: '11 a 30 dias', de: 11, ate: 30, tom: 'mais formal, propondo um acordo ou parcelamento' },
  { id: 'd31', nome: 'Mais de 30 dias', de: 31, ate: 99999, tom: 'formal e respeitoso, pedindo uma conversa para resolver' },
];

export function etapaDe(vencimento: string, ref = hoje()): Etapa | null {
  const d = difDias(ref, vencimento);
  return ETAPAS.find((e) => d >= e.de && d <= e.ate) ?? null;
}

export type DadosCobranca = { cliente: string; valor: number; vencimento: string; loja: string; pix?: string; descricao: string };

// Texto pronto, escrito por regras (usado quando a IA não está ligada).
export function mensagemPadrao(et: Etapa, canal: 'whatsapp' | 'email', d: DadosCobranca, ref = hoje()) {
  const nome = d.cliente.split(' ')[0];
  const dias = difDias(ref, d.vencimento);
  const v = brl(d.valor), venc = dataBR(d.vencimento);
  const pix = d.pix ? `\n\nSe preferir, a chave Pix é: ${d.pix}` : '';
  const corpo: Record<string, string> = {
    antes: `Oi, ${nome}! Tudo bem? Passando só para lembrar que a parcela de ${v} (${d.descricao}) vence em ${venc}. Qualquer dúvida, é só chamar.${pix}`,
    d1: `Oi, ${nome}! Tudo bem? Vi aqui que a parcela de ${v}, que venceu em ${venc}, ainda está em aberto. Deve ter passado batido, né? Se já pagou, me avisa que eu dou baixa.${pix}`,
    d4: `Olá, ${nome}. A parcela de ${v} da ${d.loja} venceu em ${venc} e segue em aberto há ${dias} dias. Consegue acertar esta semana? Se precisar de outra data, me fala que a gente combina.${pix}`,
    d11: `Olá, ${nome}. Estamos com a parcela de ${v}, vencida em ${venc} (${dias} dias), em aberto. Queremos resolver do jeito mais fácil para você: podemos dividir o valor ou combinar uma nova data. Qual opção fica melhor?${pix}`,
    d31: `Olá, ${nome}. A parcela de ${v}, vencida em ${venc}, está em aberto há ${dias} dias. Gostaríamos de conversar para encontrar uma solução que caiba no seu orçamento. Você pode responder esta mensagem ou nos dizer o melhor horário para falar?${pix}`,
  };
  const texto = corpo[et.id];
  if (canal === 'whatsapp') return { assunto: '', texto };
  const assuntos: Record<string, string> = { antes: 'Lembrete: parcela vence em ' + venc, d1: 'Parcela em aberto', d4: 'Parcela vencida em ' + venc, d11: 'Vamos combinar o pagamento da sua parcela?', d31: 'Precisamos conversar sobre sua parcela em aberto' };
  return { assunto: `${assuntos[et.id]} · ${d.loja}`, texto: texto.replace(/^Oi, /, 'Olá, ') + `\n\nAtenciosamente,\n${d.loja}` };
}
