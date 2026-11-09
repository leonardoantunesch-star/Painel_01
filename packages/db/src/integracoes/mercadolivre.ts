import { createHash, randomBytes } from 'crypto';

// Mercado Livre (API oficial): o dono conecta a conta uma vez (OAuth com PKCE) e o painel importa as vendas pagas.
const API = () => process.env.ML_API_URL || 'https://api.mercadolibre.com';
const AUTH = () => process.env.ML_AUTH_URL || 'https://auth.mercadolivre.com.br';
export const mlConfigurado = () => !!process.env.ML_CLIENT_ID && !!process.env.ML_CLIENT_SECRET && !!process.env.ML_REDIRECT_URI;

export function inicioOAuth() {
  const state = randomBytes(18).toString('base64url'); const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const u = new URL(`${AUTH()}/authorization`);
  Object.entries({ response_type: 'code', client_id: process.env.ML_CLIENT_ID!, redirect_uri: process.env.ML_REDIRECT_URI!, state, code_challenge: challenge, code_challenge_method: 'S256' }).forEach(([k, v]) => u.searchParams.set(k, v));
  return { url: u.toString(), state, verifier };
}

export type TokensML = { access: string; refresh: string; expira: number; userId: string };
async function token(corpo: Record<string, string>): Promise<TokensML> {
  const r = await fetch(`${API()}/oauth/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ client_id: process.env.ML_CLIENT_ID!, client_secret: process.env.ML_CLIENT_SECRET!, ...corpo }), signal: AbortSignal.timeout(15000) });
  const j = (await r.json().catch(() => ({}))) as any;
  if (!r.ok || !j.access_token) throw new Error(j?.message || j?.error || `Mercado Livre respondeu ${r.status}`);
  return { access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (Number(j.expires_in) || 21600) * 1000 - 60_000, userId: String(j.user_id) };
}
export const trocarCodigo = (code: string, verifier: string) => token({ grant_type: 'authorization_code', code, redirect_uri: process.env.ML_REDIRECT_URI!, code_verifier: verifier });
export const renovar = (refresh: string) => token({ grant_type: 'refresh_token', refresh_token: refresh });

export async function apelido(access: string) {
  const r = await fetch(`${API()}/users/me`, { headers: { Authorization: `Bearer ${access}` }, signal: AbortSignal.timeout(15000) });
  const j = (await r.json().catch(() => ({}))) as any; return String(j?.nickname ?? '');
}

export type ItemML = { titulo: string; sku: string; tamanho: string; qtd: number; preco: number; taxa: number };
export type PedidoML = { id: string; data: string; total: number; taxa: number; comprador: string; itens: ItemML[] };
const centavos = (v: unknown) => Math.round(Number(v || 0) * 100);
const ehTamanho = (n: string) => /^(tamanho|size|talle)$/i.test(n.trim());

// Vendas pagas desde uma data (inclusive), mais recentes primeiro, com paginação.
export async function vendasPagas(access: string, sellerId: string, desde: string): Promise<PedidoML[]> {
  const out: PedidoML[] = [];
  for (let offset = 0; offset < 1000; offset += 50) {
    const u = new URL(`${API()}/orders/search`);
    Object.entries({ seller: sellerId, 'order.status': 'paid', 'order.date_created.from': `${desde}T00:00:00.000-03:00`, sort: 'date_desc', limit: '50', offset: String(offset) }).forEach(([k, v]) => u.searchParams.set(k, v));
    const r = await fetch(u, { headers: { Authorization: `Bearer ${access}` }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Mercado Livre respondeu ${r.status}`);
    const j = (await r.json()) as any; const rs = j?.results ?? [];
    for (const o of rs) {
      const itens: ItemML[] = (o.order_items ?? []).map((i: any) => ({
        titulo: String(i?.item?.title ?? 'Item Mercado Livre').slice(0, 120), sku: String(i?.item?.seller_sku ?? ''),
        tamanho: String((i?.item?.variation_attributes ?? []).find((a: any) => ehTamanho(String(a?.name ?? '')))?.value_name ?? '-').toUpperCase().slice(0, 4),
        qtd: Number(i?.quantity || 1), preco: centavos(i?.unit_price), taxa: centavos(i?.sale_fee) * Number(i?.quantity || 1),
      }));
      out.push({ id: String(o.id), data: String(o.date_closed ?? o.date_created).slice(0, 10), total: centavos(o.total_amount), taxa: itens.reduce((s, i) => s + i.taxa, 0), comprador: String(o?.buyer?.nickname ?? ''), itens });
    }
    if (rs.length < 50) break;
  }
  return out;
}
