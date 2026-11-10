import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import perfis from '../../config/embalagens.json';
import { freteGratis } from './precos';

type Item = { produtoId: number; categoria: string; preco: number; qtd: number };
export type OpcaoFrete = { id: number; nome: string; valor: number; dias: number; token: string };
type Cotacao = { cep: string; carrinho: string; valor: number; nome: string; id: number; dias: number; expira: number };
const segredo = () => {
  const s = process.env.FRETE_SIGNING_SECRET;
  if (!s || s.length < 32) throw new Error('Configure FRETE_SIGNING_SECRET.');
  return s;
};
const assinatura = (payload: string) => createHmac('sha256', segredo()).update(payload).digest('base64url');
function carrinho(itens: Item[]) {
  const agrupados = new Map<number, { id: number; preco: number; qtd: number }>();
  for (const i of itens) {
    const atual = agrupados.get(i.produtoId);
    agrupados.set(i.produtoId, { id: i.produtoId, preco: i.preco, qtd: (atual?.qtd || 0) + i.qtd });
  }
  return createHash('sha256').update(JSON.stringify([...agrupados.values()].sort((a,b) => a.id-b.id))).digest('hex');
}
export function validarFrete(token: string, cep: string, itens: Item[]): Cotacao {
  try {
    const [payload, sig, extra] = token.split('.');
    if (!payload || !sig || extra) throw Error();
    const esperado = Buffer.from(assinatura(payload)); const recebido = Buffer.from(sig);
    if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) throw Error();
    const q = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Cotacao;
    if (q.expira < Date.now() || q.cep !== cep || q.carrinho !== carrinho(itens) || !Number.isInteger(q.valor) || q.valor < 0) throw Error();
    return q;
  } catch { throw new Error('Calcule o frete novamente: a cotação expirou ou a sacola mudou.'); }
}
export async function cotarFrete(cep: string, itens: Item[]): Promise<OpcaoFrete[]> {
  segredo();
  const token = process.env.MELHOR_ENVIO_TOKEN;
  const origem = process.env.MELHOR_ENVIO_CEP_ORIGEM?.replace(/\D/g, '');
  const contato = process.env.MELHOR_ENVIO_CONTATO;
  if (!token || !origem || !/^\d{8}$/.test(origem) || !contato) throw new Error('Configure a conta do Melhor Envio.');
  const products = itens.map(i => {
    const medidas = (perfis as Record<string, { width: number | null; height: number | null; length: number | null; weight: number | null }>)[i.categoria];
    if (!medidas || Object.values(medidas).some(n => typeof n !== 'number' || !Number.isFinite(n) || n <= 0)) throw new Error(`Configure peso e medidas de ${i.categoria}.`);
    return { id: String(i.produtoId), ...medidas, quantity: i.qtd, insurance_value: i.preco / 100 };
  });
  const base = process.env.MELHOR_ENVIO_SANDBOX === '1' ? 'https://sandbox.melhorenvio.com.br' : 'https://www.melhorenvio.com.br';
  const r = await fetch(`${base}/api/v2/me/shipment/calculate`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': `EderModas (${contato})` },
    body: JSON.stringify({ from: { postal_code: origem }, to: { postal_code: cep }, products, options: { receipt: false, own_hand: false }, ...(process.env.MELHOR_ENVIO_SERVICOS ? { services: process.env.MELHOR_ENVIO_SERVICOS } : {}) }),
    signal: AbortSignal.timeout(20000), cache: 'no-store',
  });
  if (!r.ok) throw new Error(`Cotação indisponível (${r.status}).`);
  const resultado: unknown = await r.json();
  if (!Array.isArray(resultado)) throw new Error('Resposta de frete inválida.');
  const gratis = freteGratis(itens.reduce((s,i) => s + i.preco * i.qtd, 0));
  const hash = carrinho(itens);
  const disponiveis = resultado.filter(q => !q.error && (q.custom_price ?? q.price) != null && String(q.custom_price ?? q.price).trim() !== '' && Number.isFinite(Number(q.custom_price ?? q.price)) && Number(q.custom_price ?? q.price) >= 0 && (q.custom_delivery_time ?? q.delivery_time) != null && Number.isFinite(Number(q.custom_delivery_time ?? q.delivery_time)) && Number(q.custom_delivery_time ?? q.delivery_time) >= 0 && Number.isInteger(q.id));
  disponiveis.sort((a,b) => Number(a.custom_price ?? a.price) - Number(b.custom_price ?? b.price));
  // O frete gratuito cobre a opção econômica disponível para o CEP.
  return (gratis ? disponiveis.slice(0,1) : disponiveis).map(q => {
    const valor = gratis ? 0 : Math.round(Number(q.custom_price ?? q.price) * 100);
    const nome = `${q.company?.name || ''} ${q.name}`.trim();
    const dias = Number(q.custom_delivery_time ?? q.delivery_time);
    const payload = Buffer.from(JSON.stringify({ cep, carrinho: hash, valor, nome, id: q.id, dias, expira: Date.now() + 15 * 60e3 } satisfies Cotacao)).toString('base64url');
    return { id: q.id, nome, valor, dias, token: `${payload}.${assinatura(payload)}` };
  });
}
