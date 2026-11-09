import { db, mensagens, clientes, usuarios, perguntas, analisarPorRegras } from '@eder/db';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { assinaturaMeta, enviarTexto, waEnvio } from '@/lib/whatsapp';
import { retrato } from '@/lib/dados';
import { responderDono, resumoDiretoria } from '@/lib/ia';
import { respostaPorRegras, resumoPorRegras } from '@/lib/textos';

// Assistente do dono: só números cadastrados em Configurações, de pessoas ativas com perfil dono ou financeiro.
async function assistente(tel: string, texto: string, msgId: string) {
  const [u] = await db.select().from(usuarios).where(and(eq(usuarios.whatsapp, tel), eq(usuarios.ativo, true), inArray(usuarios.papel, ['dono', 'financeiro'])));
  if (!u) return false;
  const [ja] = await db.select({ id: perguntas.id }).from(perguntas).where(eq(perguntas.texto, `[wa:${msgId}] ${texto}`.slice(0, 600)));
  if (ja) return true; // aviso repetido da Meta
  const d = await retrato();
  const resumo = /^\s*(resumo|relat[óo]rio)\b/i.test(texto);
  const resp = resumo ? ((await resumoDiretoria(d)) ?? resumoPorRegras(d)) : ((await responderDono(texto, d)) ?? respostaPorRegras(texto, d));
  await db.insert(perguntas).values({ tipo: resumo ? 'resumo' : 'pergunta', texto: `[wa:${msgId}] ${texto}`.slice(0, 600), resposta: resp, feitaPor: u.id, respondidaEm: new Date() });
  if (waEnvio()) await enviarTexto(tel, resp).catch((e) => console.error('WhatsApp:', e.message));
  return true;
}

// Verificação do endereço, feita uma vez pela Meta ao cadastrar o webhook.
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const tok = process.env.WA_VERIFY_TOKEN;
  if (tok && u.get('hub.mode') === 'subscribe' && u.get('hub.verify_token') === tok) return new Response(u.get('hub.challenge') ?? '');
  return new Response('proibido', { status: 403 });
}

// Mensagens recebidas no WhatsApp da loja entram na central de clientes.
export async function POST(req: Request) {
  const bruto = await req.text();
  if (!assinaturaMeta(bruto, req.headers.get('x-hub-signature-256'))) return new Response('assinatura inválida', { status: 401 });
  let j: any; try { j = JSON.parse(bruto); } catch { return new Response('ok'); }
  for (const e of j?.entry ?? []) for (const ch of e?.changes ?? []) {
    const v = ch?.value; const nomes = new Map<string, string>((v?.contacts ?? []).map((c: any) => [String(c.wa_id), String(c?.profile?.name ?? '')]));
    for (const m of v?.messages ?? []) {
      if (m?.type !== 'text' || !m?.text?.body || !m?.id) continue;
      const tel = String(m.from).replace(/\D/g, '').slice(0, 15), texto = String(m.text.body).slice(0, 3000);
      if (await assistente(tel, texto, String(m.id))) continue;
      const local = tel.replace(/^55/, '');
      const [cli] = await db.select({ id: clientes.id, nome: clientes.nome }).from(clientes).where(sql`${clientes.telefone} in (${tel}, ${local})`).limit(1);
      await db.insert(mensagens).values({ canal: 'whatsapp', clienteId: cli?.id ?? null, autorNome: cli?.nome ?? (nomes.get(tel) || `WhatsApp ${local}`).slice(0, 80), autorContato: tel, texto, externoId: String(m.id).slice(0, 120), recebidaEm: new Date(Number(m.timestamp) * 1000 || Date.now()), analise: analisarPorRegras(texto) }).onConflictDoNothing();
    }
  }
  return new Response('ok');
}
