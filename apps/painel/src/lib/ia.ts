import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import type { Analise } from '@eder/db';
import { analisarPorRegras, respostaPorRegras } from '@eder/db';

// IA da Anthropic (Claude). Sem ANTHROPIC_API_KEY, tudo continua funcionando com as regras automáticas.
// Os dados enviados à IA são só os necessários para a tarefa (texto da mensagem, números do caixa), sem telefone nem e-mail.
const chave = process.env.ANTHROPIC_API_KEY;
const modelo = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';
export const iaLigada = !!chave;

// IA pela assinatura Claude (Cowork): uma tarefa agendada lê o banco, escreve as análises e os rascunhos
// e grava a hora da última rodada em config 'cowork'. O painel só lê o que ela deixou pronto.
export async function statusCowork(): Promise<{ ativo: boolean; ultima: string | null }> {
  const { db, config } = await import('@eder/db'); const { eq } = await import('drizzle-orm');
  const [c] = await db.select().from(config).where(eq(config.chave, 'cowork'));
  const ultima = (c?.valor as { ultimaRodada?: string } | undefined)?.ultimaRodada ?? null;
  return { ativo: !!ultima && Date.now() - new Date(ultima).getTime() < 3 * 864e5, ultima };
}
const cli = chave ? new Anthropic({ apiKey: chave }) : null;

async function pedir(sistema: string, usuario: string, max = 900): Promise<string | null> {
  if (!cli) return null;
  try {
    const r = await cli.messages.create({ model: modelo, max_tokens: max, system: sistema, messages: [{ role: 'user', content: usuario }] });
    return r.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim() || null;
  } catch (e) {
    console.error('IA indisponível:', (e as Error).message);
    return null;
  }
}

const TEMAS = ['Entrega e prazo', 'Item faltando ou errado', 'Atendimento', 'Tamanho e caimento', 'Qualidade da peça', 'Preço e pagamento', 'Troca e devolução', 'Site e pedido online', 'Outros'];

export async function analisar(texto: string): Promise<Analise> {
  const r = await pedir(
    `Você analisa mensagens de clientes de uma loja de roupas brasileira. Separe a mensagem em observações: cada elogio ou problema vira um item, com o trecho exato da mensagem. Temas permitidos: ${TEMAS.join('; ')}. Classifique o tom geral em: furioso, confuso, elogio ou neutro. Responda só com JSON no formato {"observacoes":[{"tipo":"positivo"|"negativo","tema":"...","trecho":"..."}],"tom":"..."}.`,
    texto, 600);
  if (r) {
    try {
      const j = JSON.parse(r.replace(/^```json?|```$/g, '').trim());
      const obs = (Array.isArray(j.observacoes) ? j.observacoes : []).filter((o: any) => (o.tipo === 'positivo' || o.tipo === 'negativo') && TEMAS.includes(o.tema) && typeof o.trecho === 'string').slice(0, 12);
      const tom = ['furioso', 'confuso', 'elogio', 'neutro'].includes(j.tom) ? j.tom : 'neutro';
      return { observacoes: obs, tom, fonte: 'ia', analisadoEm: new Date().toISOString() };
    } catch {}
  }
  return analisarPorRegras(texto);
}

export async function sugerirResposta(nome: string, texto: string, a: Analise | null, loja: string): Promise<{ texto: string; fonte: 'ia' | 'regras' }> {
  const r = await pedir(
    `Você responde clientes de uma loja de roupas brasileira (${loja}). Escreva uma resposta curta (até 90 palavras), em português do Brasil, no tom adequado: se o cliente está furioso, reconheça o problema e peça desculpas sem se justificar; se está confuso, explique passo a passo com calma; se elogiou, agradeça com calor e sem exagero. Trate cada problema citado com uma ação concreta. Não prometa reembolso, prazo ou brinde específicos. Assine como ${loja}. Responda só com o texto.`,
    `Cliente: ${nome.split(' ')[0]}\nTom percebido: ${a?.tom ?? 'neutro'}\nMensagem: ${texto}`, 400);
  return r ? { texto: r, fonte: 'ia' } : { texto: respostaPorRegras(nome, a, loja), fonte: 'regras' };
}

export async function textoCobranca(etapaTom: string, canal: 'whatsapp' | 'email', dados: { cliente: string; valor: string; vencimento: string; dias: number; descricao: string; loja: string; pix?: string }) {
  const r = await pedir(
    `Você escreve mensagens de cobrança para uma loja de roupas brasileira. Tom desta etapa: ${etapaTom}. Regras: sem ameaça, sem expor o cliente, sem juros ou multas que não foram informados, respeitando o Código de Defesa do Consumidor. ${canal === 'whatsapp' ? 'Formato WhatsApp: até 70 palavras, sem assunto.' : 'Formato e-mail: primeira linha "Assunto: ...", depois o corpo, até 120 palavras.'} Responda só com o texto.`,
    JSON.stringify({ ...dados, cliente: dados.cliente.split(' ')[0] }), 400);
  if (!r) return null;
  if (canal === 'email') { const m = r.match(/^Assunto:\s*(.+)\n+([\s\S]*)$/); return m ? { assunto: m[1].trim(), texto: m[2].trim() } : { assunto: `Parcela em aberto · ${dados.loja}`, texto: r }; }
  return { assunto: '', texto: r };
}

export async function resumoDiretoria(dados: object): Promise<string | null> {
  return pedir(
    'Você prepara o resumo semanal para a reunião de diretoria de uma loja de roupas brasileira. Use linguagem de reunião, direta, em português do Brasil. Estrutura: "Resumo em uma frase", depois seções curtas: Vendas, Caixa e previsão, Cobrança, Clientes (o que mais doeu), Decisões sugeridas (3 itens). Use só os números fornecidos, sem inventar dados. Até 300 palavras, em texto simples com títulos em linhas próprias.',
    JSON.stringify(dados), 1100);
}

export async function responderDono(pergunta: string, dados: object): Promise<string | null> {
  return pedir(
    'Você é o assistente do dono de uma loja de roupas. Responda em português do Brasil, em até 80 palavras, usando somente os dados fornecidos. Se a resposta não estiver nos dados, diga isso e sugira onde olhar no painel. Valores em reais.',
    `Dados de hoje: ${JSON.stringify(dados)}\n\nPergunta: ${pergunta}`, 400);
}
