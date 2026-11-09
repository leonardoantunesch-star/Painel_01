import { createHmac, timingSafeEqual } from 'crypto';

// Mercado Pago, usado pela loja (Pix) e pelo painel (sincronizar vendas da maquininha Point).
const API = () => process.env.MP_API_URL || 'https://api.mercadopago.com';
export const mpLigado = () => !!process.env.MP_ACCESS_TOKEN;
export const pixLigado = () => mpLigado() && !!process.env.MP_WEBHOOK_SECRET && !!process.env.SITE_URL;
export type Pix = { pagamentoId: string; qr: string; qrBase64: string; expira: string };
const auth = () => ({ Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` });

export async function criarPix(referencia: string, total: number, email: string, descricao: string): Promise<Pix> {
  const expira = new Date(Date.now() + 30 * 60e3).toISOString().replace('Z', '-00:00');
  const r = await fetch(`${API()}/v1/payments`, {
    method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json', 'X-Idempotency-Key': `pix-${referencia}-${Math.floor(Date.now() / 1800e3)}` },
    body: JSON.stringify({ transaction_amount: total / 100, description: descricao, payment_method_id: 'pix', external_reference: referencia, payer: { email }, date_of_expiration: expira, notification_url: `${process.env.SITE_URL}/api/mp/webhook` }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Mercado Pago respondeu ${r.status}`);
  const j = (await r.json()) as any; const t = j?.point_of_interaction?.transaction_data;
  if (!j?.id || !t?.qr_code) throw new Error('Resposta do Mercado Pago sem QR Code');
  return { pagamentoId: String(j.id), qr: t.qr_code, qrBase64: t.qr_code_base64 ?? '', expira };
}

export async function consultar(id: string): Promise<{ status: string; referencia: string; valor: number } | null> {
  if (!/^\d{1,20}$/.test(id)) return null;
  const r = await fetch(`${API()}/v1/payments/${id}`, { headers: auth(), signal: AbortSignal.timeout(15000) });
  if (!r.ok) return null;
  const j = (await r.json()) as any;
  return { status: j.status, referencia: String(j.external_reference ?? ''), valor: Math.round(Number(j.transaction_amount) * 100) };
}

export type PagamentoMP = { id: string; data: string; valor: number; taxa: number; descricao: string; tipo: string; referencia: string; ponto: boolean; mercadoLivre: boolean };
// Busca pagamentos aprovados num período (maquininha Point, link de pagamento, Pix da conta etc.).
export async function buscarAprovados(desde: string, ate: string): Promise<PagamentoMP[]> {
  const out: PagamentoMP[] = [];
  for (let offset = 0; offset < 2000; offset += 100) {
    const u = new URL(`${API()}/v1/payments/search`);
    Object.entries({ sort: 'date_created', criteria: 'asc', range: 'date_created', begin_date: `${desde}T00:00:00.000-03:00`, end_date: `${ate}T23:59:59.999-03:00`, status: 'approved', limit: '100', offset: String(offset) }).forEach(([k, v]) => u.searchParams.set(k, v));
    const r = await fetch(u, { headers: auth(), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Mercado Pago respondeu ${r.status}`);
    const j = (await r.json()) as any; const rs = j?.results ?? [];
    for (const p of rs) out.push({
      id: String(p.id), data: String(p.date_approved ?? p.date_created).slice(0, 10), valor: Math.round(Number(p.transaction_amount) * 100),
      taxa: Math.round((p.fee_details ?? []).reduce((s: number, f: any) => s + Number(f.amount || 0), 0) * 100),
      descricao: String(p.description ?? ''), tipo: String(p.payment_type_id ?? ''), referencia: String(p.external_reference ?? ''),
      ponto: String(p?.point_of_interaction?.type ?? '').toUpperCase().includes('POINT'),
      // Venda do Mercado Livre paga pelo Mercado Pago: entra pela conexão do Mercado Livre (com as taxas certas), não aqui.
      mercadoLivre: String(p.marketplace ?? '').toUpperCase() === 'MELI' || String(p?.order?.type ?? '') === 'mercadolibre',
    });
    if (rs.length < 100) break;
  }
  return out;
}

// Assinatura do aviso: HMAC-SHA256 de "id:<data.id>;request-id:<x-request-id>;ts:<ts>;".
export function assinaturaValida(xSignature: string | null, xRequestId: string | null, dataId: string): boolean {
  const s = process.env.MP_WEBHOOK_SECRET; if (!s || !xSignature) return false;
  const partes = Object.fromEntries(xSignature.split(',').map((p) => p.trim().split('=') as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(partes.ts) / (partes.ts.length > 10 ? 1000 : 1)) > 600) return false;
  const manifesto = `id:${dataId.toLowerCase()};${xRequestId ? `request-id:${xRequestId};` : ''}ts:${partes.ts};`;
  const a = Buffer.from(createHmac('sha256', s).update(manifesto).digest('hex')), b = Buffer.from(partes.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
