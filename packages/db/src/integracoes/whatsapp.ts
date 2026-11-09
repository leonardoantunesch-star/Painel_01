import { createHmac, timingSafeEqual } from 'crypto';

// WhatsApp Business (API oficial da Meta, Cloud API), usado pelo painel e pela loja.
const API = () => process.env.WA_API_URL || 'https://graph.facebook.com';
const VER = () => process.env.WA_GRAPH_VERSION || 'v21.0';
export const waEnvio = () => !!process.env.WA_TOKEN && !!process.env.WA_PHONE_ID;
export const waModeloCobranca = () => (waEnvio() && process.env.WA_TEMPLATE_COBRANCA) || '';
export const waModeloCodigo = () => (waEnvio() && process.env.WA_TEMPLATE_CODIGO) || '';
export const numeroBR = (t: string) => { const d = t.replace(/\D/g, ''); return d.startsWith('55') && d.length >= 12 ? d : '55' + d; };

async function enviar(corpo: object) {
  const r = await fetch(`${API()}/${VER()}/${process.env.WA_PHONE_ID}/messages`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.WA_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...corpo }), signal: AbortSignal.timeout(15000),
  });
  const j = (await r.json().catch(() => ({}))) as any;
  if (!r.ok) throw new Error(j?.error?.message ?? `WhatsApp respondeu ${r.status}`);
  return String(j?.messages?.[0]?.id ?? '');
}

// Texto livre: só dentro de 24 h depois da última mensagem da pessoa (regra da Meta).
export const enviarTexto = (para: string, texto: string) => enviar({ to: numeroBR(para), type: 'text', text: { body: texto.slice(0, 4000), preview_url: false } });

// Modelo de cobrança aprovado: {{1}} nome, {{2}} valor, {{3}} vencimento.
export const enviarModelo = (para: string, nome: string, valor: string, venc: string) => enviar({
  to: numeroBR(para), type: 'template',
  template: { name: waModeloCobranca(), language: { code: 'pt_BR' }, components: [{ type: 'body', parameters: [nome, valor, venc].map((t) => ({ type: 'text', text: t })) }] },
});

// Modelo de autenticação da Meta (código de acesso): o código vai no corpo e no botão "copiar código".
export const enviarCodigo = (para: string, codigo: string) => enviar({
  to: numeroBR(para), type: 'template',
  template: { name: waModeloCodigo(), language: { code: 'pt_BR' }, components: [{ type: 'body', parameters: [{ type: 'text', text: codigo }] }, { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: codigo }] }] },
});

export function assinaturaMeta(corpo: string, cabecalho: string | null) {
  const s = process.env.WA_APP_SECRET; if (!s || !cabecalho?.startsWith('sha256=')) return false;
  const a = Buffer.from(createHmac('sha256', s).update(corpo).digest('hex')), b = Buffer.from(cabecalho.slice(7));
  return a.length === b.length && timingSafeEqual(a, b);
}

// Sobe um arquivo para a Meta e devolve o id da mídia (assim o PDF não precisa de link público).
export async function enviarMidia(arquivo: Buffer, nome: string, tipo = 'application/pdf') {
  const fd = new FormData();
  fd.append('messaging_product', 'whatsapp'); fd.append('type', tipo);
  fd.append('file', new Blob([new Uint8Array(arquivo)], { type: tipo }), nome);
  const r = await fetch(`${API()}/${VER()}/${process.env.WA_PHONE_ID}/media`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.WA_TOKEN}` }, body: fd, signal: AbortSignal.timeout(30000) });
  const j = (await r.json().catch(() => ({}))) as any;
  if (!r.ok || !j?.id) throw new Error(j?.error?.message ?? `WhatsApp respondeu ${r.status}`);
  return String(j.id);
}

// Modelo com documento no cabeçalho (relatórios). Funciona fora da janela de 24 h, por ser modelo aprovado.
export const enviarModeloDocumento = (para: string, modelo: string, midiaId: string, nomeArquivo: string, textos: string[]) => enviar({
  to: numeroBR(para), type: 'template',
  template: { name: modelo, language: { code: 'pt_BR' }, components: [
    { type: 'header', parameters: [{ type: 'document', document: { id: midiaId, filename: nomeArquivo } }] },
    { type: 'body', parameters: textos.map((t) => ({ type: 'text', text: t })) },
  ] },
});
