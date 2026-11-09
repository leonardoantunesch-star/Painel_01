import type { Analise, Observacao } from '../schema';

// Leitura por regras (usada quando a IA não está ligada). Divide a mensagem em trechos,
// identifica o assunto de cada um e se é elogio ou problema.
export const TEMAS: Record<string, string[]> = {
  'Entrega e prazo': ['entrega', 'entregue', 'chegou', 'chegar', 'prazo', 'demor', 'atras', 'correio', 'frete', 'envio', 'rápid', 'rapid'],
  'Item faltando ou errado': ['faltando', 'faltou', 'veio sem', 'não veio', 'nao veio', 'errad', 'trocad', 'outro tamanho', 'outra cor', 'incomplet'],
  'Atendimento': ['atendimento', 'atendente', 'suporte', 'respond', 'resposta', 'whats', 'ninguém', 'ninguem', 'educad', 'atencios', 'vendedor'],
  'Troca e devolução': ['troca', 'trocar', 'devolu', 'reembolso', 'estorno'],
  'Tamanho e caimento': ['tamanho', 'apertad', 'larg', 'grande', 'pequen', 'caimento', 'vestiu', 'modelagem', 'forma'],
  'Qualidade da peça': ['qualidade', 'tecido', 'peça', 'peca', 'costura', 'rasg', 'desbot', 'furad', 'defeito', 'linha solta', 'encolheu', 'bolinha'],
  'Preço e pagamento': ['preço', 'preco', 'caro', 'barat', 'pix', 'pagamento', 'parcel', 'cobran', 'boleto', 'desconto'],
  'Site e pedido online': ['site', 'carrinho', 'finalizar', 'link', 'cadastro', 'pedido online'],
};
const NEG = ['não', 'nao', 'nunca', 'ninguém', 'ninguem', 'faltando', 'faltou', 'atras', 'demor', 'ruim', 'péssim', 'pessim', 'horrível', 'horrivel', 'defeito', 'errad', 'problema', 'rasg', 'desbot', 'caro', 'apertad', 'decepcion', 'absurdo', 'descaso', 'sem resposta', 'veio sem'];
const POS = ['rápid', 'rapid', 'ótim', 'otim', 'adorei', 'amei', 'perfeit', 'lind', 'bom', 'boa', 'excelente', 'antes do prazo', 'recomendo', 'maravilh', 'gostei', 'atencios', 'caprich', 'parabéns', 'parabens', 'certinho', 'top'];
const RAIVA = ['absurdo', 'vergonha', 'nunca mais', 'procon', 'reclame aqui', 'palhaçada', 'palhacada', 'descaso', 'ridícul', 'ridicul', 'péssim', 'pessim', 'horrível', 'horrivel', 'quero meu dinheiro', '!!!'];
const DUVIDA = ['não entendi', 'nao entendi', 'como faço', 'como faco', 'onde', 'qual é', 'qual e', 'dúvida', 'duvida', 'sabe me dizer', 'consigo'];

const tem = (t: string, ks: string[]) => ks.some((k) => t.includes(k));

export function analisarPorRegras(texto: string): Analise {
  const t = texto.toLowerCase();
  const trechos = texto.split(/\s*(?:[.;!?\n,]+|\s+mas\s+|\s+porém\s+|\s+porem\s+|\s+e\s+(?=(?:não|nao|ninguém|ninguem|veio|chegou|foi|o\s|a\s|os\s|as\s|tecido|atendimento|entrega)))\s*/i).map((s) => s.trim().replace(/^(?:mas|porém|porem|e|só que|so que)\s+/i, '')).filter((s) => s.length > 2);
  const obs: Observacao[] = [];
  for (const tr of trechos) {
    const l = tr.toLowerCase();
    const tema = Object.entries(TEMAS).find(([, ks]) => tem(l, ks))?.[0];
    if (!tema) continue;
    const neg = tem(l, NEG), pos = tem(l, POS);
    if (!neg && !pos) continue;
    obs.push({ tipo: neg ? 'negativo' : 'positivo', tema, trecho: tr });
  }
  const negs = obs.filter((o) => o.tipo === 'negativo').length;
  let tom: Analise['tom'] = 'neutro';
  const gritos = (texto.match(/[A-ZÁÉÍÓÚÃÕÇ]{4,}/g) || []).length >= 2;
  if (tem(t, RAIVA) || gritos) tom = 'furioso';
  else if ((texto.match(/\?/g) || []).length >= 1 && tem(t, DUVIDA)) tom = 'confuso';
  else if (negs === 0 && obs.some((o) => o.tipo === 'positivo')) tom = 'elogio';
  return { observacoes: obs, tom, fonte: 'regras', analisadoEm: new Date().toISOString() };
}
