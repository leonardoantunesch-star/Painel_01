import type { Analise } from '../schema';

// Resposta sugerida por regras, no tom certo para cada caso (usada quando a IA não está ligada).
const ACAO: Record<string, string> = {
  'Entrega e prazo': 'vou verificar agora com a transportadora onde está o seu pedido e te passo a previsão ainda hoje',
  'Item faltando ou errado': 'vamos enviar a peça que faltou (ou trocar a errada) sem custo para você',
  'Atendimento': 'você deveria ter tido resposta antes, e a partir de agora eu mesmo acompanho o seu caso',
  'Tamanho e caimento': 'a troca de tamanho é por nossa conta, é só me dizer qual tamanho prefere',
  'Qualidade da peça': 'queremos ver a peça: podemos trocar ou devolver o valor, como você preferir',
  'Preço e pagamento': 'vou conferir o pagamento e te explicar cada valor',
  'Troca e devolução': 'vou te passar agora o passo a passo da troca, sem custo de envio',
  'Site e pedido online': 'vou finalizar o pedido por aqui mesmo para você',
};

export function respostaPorRegras(nome: string, a: Analise | null, loja: string): string {
  const n = nome.split(' ')[0];
  const negs = [...new Set((a?.observacoes ?? []).filter((o) => o.tipo === 'negativo').map((o) => o.tema))];
  const pos = (a?.observacoes ?? []).filter((o) => o.tipo === 'positivo').map((o) => o.tema.toLowerCase());
  const acoes = negs.map((t) => ACAO[t]).filter(Boolean);
  switch (a?.tom) {
    case 'furioso':
      return `${n}, você tem toda razão em reclamar, e peço desculpas pelo transtorno. ${acoes.length ? 'Já estou resolvendo: ' + acoes.join('; ') + '.' : 'Quero resolver isso hoje.'} Pode me responder por aqui que eu acompanho até o fim.\n${loja}`;
    case 'confuso':
      return `Oi, ${n}! Vou te explicar com calma. ${acoes.length ? acoes.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.' : 'Me conta em qual parte ficou a dúvida que eu te ajudo passo a passo.'} Se preferir, posso te ligar.\n${loja}`;
    case 'elogio':
      return `Que alegria ler isso, ${n}! Obrigado por comprar com a gente${pos.length ? ' e por comentar sobre ' + [...new Set(pos)].join(' e ') : ''}. Esperamos te ver de novo em breve.\n${loja}`;
    default:
      return `Oi, ${n}! Obrigado pela mensagem.${pos.length ? ' Que bom que gostou de ' + [...new Set(pos)].join(' e ') + '.' : ''} ${acoes.length ? 'Sobre o que não saiu como esperado: ' + acoes.join('; ') + '.' : 'Estamos à disposição.'}\n${loja}`;
  }
}
