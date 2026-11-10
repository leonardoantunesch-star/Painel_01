import 'server-only';
import type { Pix } from './mp';
const API = 'https://api.mercadopago.com';
const headers = () => ({ Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' });
export function pagamentoLigado() {
  return !!process.env.MP_ACCESS_TOKEN && !!process.env.MP_WEBHOOK_SECRET && /^https:\/\//.test(process.env.SITE_URL || '');
}
function site() { return process.env.SITE_URL!.replace(/\/$/, ''); }
export async function criarPixPedido(codigo: string, total: number, email: string, chave: string): Promise<Pix> {
  const expira = new Date(Date.now() + 30 * 60e3).toISOString();
  const r = await fetch(`${API}/v1/payments`, { method: 'POST', headers: { ...headers(), 'X-Idempotency-Key': `eder-${chave}-pix` }, body: JSON.stringify({ transaction_amount: total/100, description: `Pedido ${codigo} — Eder Modas`, payment_method_id: 'pix', external_reference: codigo, metadata: { checkout_key: chave }, payer: { email }, date_of_expiration: expira, notification_url: `${site()}/api/mp/webhook` }), signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!r.ok) throw new Error(`Pix ${r.status}`);
  const p = await r.json(); const qr = p.point_of_interaction?.transaction_data;
  if (!p.id || !qr?.qr_code) throw new Error('Pix sem código.');
  return { pagamentoId: String(p.id), qr: qr.qr_code, qrBase64: qr.qr_code_base64 || '', expira: p.date_of_expiration || expira };
}
export async function criarCartao(codigo: string, total: number, email: string, chave: string) {
  // Exclui os tipos que não são cartão, inclusive Pix: o desconto é exclusivo do fluxo Pix.
  const metodos = await fetch(`${API}/v1/payment_methods`, { headers: headers(), signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!metodos.ok) throw new Error('Não foi possível consultar os meios de pagamento.');
  const lista: { payment_type_id: string }[] = await metodos.json();
  const excluded_payment_types = [...new Set(lista.map(m => m.payment_type_id))].filter(t => !['credit_card','debit_card','prepaid_card'].includes(t)).map(id => ({ id }));
  const r = await fetch(`${API}/checkout/preferences`, { method: 'POST', headers: headers(), body: JSON.stringify({
    items: [{ id: codigo, title: `Pedido ${codigo} — Eder Modas`, currency_id: 'BRL', quantity: 1, unit_price: total/100 }],
    payer: { email }, external_reference: codigo, metadata: { checkout_key: chave },
    payment_methods: { excluded_payment_types }, notification_url: `${site()}/api/mp/webhook`,
    back_urls: { success: `${site()}/pagamento/retorno`, pending: `${site()}/pagamento/retorno`, failure: `${site()}/pagamento/retorno` }, auto_return: 'approved',
    expires: true, expiration_date_to: new Date(Date.now() + 30 * 60e3).toISOString(),
  }), signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!r.ok) throw new Error(`Cartão ${r.status}`);
  const pref = await r.json();
  const url = process.env.MP_SANDBOX === '1' ? pref.sandbox_init_point : pref.init_point;
  if (typeof url !== 'string' || !/^https:\/\/(?:(?:www|sandbox)\.)?mercadopago\.com\.br\//.test(url)) throw new Error('Link de pagamento inválido.');
  return url as string;
}
export async function consultarPagamento(id: string) {
  if (!/^\d{1,20}$/.test(id)) return null;
  const r = await fetch(`${API}/v1/payments/${id}`, { headers: headers(), signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!r.ok) throw new Error(`Consulta Mercado Pago ${r.status}`);
  const p = await r.json();
  return { status: String(p.status), referencia: String(p.external_reference || ''), valor: Math.round(Number(p.transaction_amount)*100), moeda: String(p.currency_id), tipo: String(p.payment_type_id), metodo: String(p.payment_method_id), chave: String(p.metadata?.checkout_key || '') };
}
