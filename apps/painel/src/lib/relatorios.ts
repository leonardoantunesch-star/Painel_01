import 'server-only';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { db, pedidos, lancamentos, contas, mensagens, relatorios, usuarios, config, resumos, brl, dataBR, addDias, hoje, nomeMes, mesExtenso, wa, type Analise } from '@eder/db';
import { and, desc, eq, gte, lt, lte, sql } from 'drizzle-orm';
import { abc } from './gestao';
import { LOGO_PATHS, LOGO_VIEWBOX } from './marca-pdf';
import { cancelarPedidosVencidos } from './pedidos-vencidos';

const CANAL: Record<string, string> = { loja: 'Loja online', whatsapp: 'WhatsApp', balcao: 'Balcão', maquininha: 'Maquininha', marketplace: 'Marketplace' };
export { CANAL };

// Números de um período fechado (ini e fim inclusivos, datas de São Paulo). Usado pela página, pelo PDF e pelo WhatsApp.
export async function dadosRelatorio(ini: string, fim: string) {
  const iniTs = new Date(ini + 'T00:00:00-03:00'), fimTs = new Date(addDias(fim, 1) + 'T00:00:00-03:00');
  const dias = Math.round((fimTs.getTime() - iniTs.getTime()) / 864e5);
  const antIni = new Date(iniTs.getTime() - dias * 864e5);
  const [ps, ls, cs, ms, [ant]] = await Promise.all([
    db.select().from(pedidos).where(and(gte(pedidos.criadoEm, iniTs), lt(pedidos.criadoEm, fimTs), sql`${pedidos.status} <> 'cancelado'`)),
    db.select().from(lancamentos).where(and(gte(lancamentos.data, ini), lte(lancamentos.data, fim))),
    db.select().from(contas),
    db.select().from(mensagens).where(and(gte(mensagens.recebidaEm, iniTs), lt(mensagens.recebidaEm, fimTs))),
    db.select({ t: sql<number>`coalesce(sum(${pedidos.total}),0)::int` }).from(pedidos).where(and(gte(pedidos.criadoEm, antIni), lt(pedidos.criadoEm, iniTs), sql`${pedidos.status} <> 'cancelado'`)),
  ]);
  const total = ps.reduce((s, x) => s + x.total, 0);
  const canais = Object.entries(ps.reduce<Record<string, number>>((a, x) => ({ ...a, [x.canal]: (a[x.canal] || 0) + x.total }), {})).sort((a, b) => b[1] - a[1]);
  const prods = new Map<string, { q: number; v: number }>();
  for (const x of ps) for (const i of x.itens) { const r = prods.get(i.nome) ?? { q: 0, v: 0 }; r.q += i.qtd; r.v += i.preco * i.qtd; prods.set(i.nome, r); }
  const topProd = [...prods.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 5);
  const cat = (tipo: string) => Object.entries(ls.filter((l) => l.tipo === tipo).reduce<Record<string, number>>((a, l) => ({ ...a, [l.categoria]: (a[l.categoria] || 0) + l.valor }), {})).sort((a, b) => b[1] - a[1]);
  const entradas = ls.filter((l) => l.tipo === 'entrada').reduce((s, l) => s + l.valor, 0), saidas = ls.filter((l) => l.tipo === 'saida').reduce((s, l) => s + l.valor, 0);
  const vencido = cs.filter((c) => c.tipo === 'receber' && !c.pagoEm && c.vencimento <= fim).reduce((s, c) => s + c.valor, 0);
  const recebido = cs.filter((c) => c.tipo === 'receber' && c.pagoEm && c.pagoEm >= ini && c.pagoEm <= fim).reduce((s, c) => s + c.valor, 0);
  const proxFim = addDias(fim, 7);
  const aPagar = cs.filter((c) => c.tipo === 'pagar' && !c.pagoEm && c.vencimento > fim && c.vencimento <= proxFim).reduce((s, c) => s + c.valor, 0);
  const temasM = new Map<string, number>(); let elogios = 0;
  for (const m of ms) for (const o of (m.analise as Analise | null)?.observacoes ?? []) { if (o.tipo === 'negativo') temasM.set(o.tema, (temasM.get(o.tema) || 0) + 1); else elogios++; }
  const notas = ms.filter((m) => m.nota !== null).map((m) => m.nota!);
  return {
    ini, fim, total, pedidos: ps.length, ticket: ps.length ? Math.round(total / ps.length) : 0, anterior: ant?.t ?? 0,
    canais, topProd, saidasCat: cat('saida'), entradas, saidas, vencido, recebido, aPagarProxSemana: aPagar,
    mensagens: ms.length, elogios, notaMedia: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null, avaliacoes: notas.length,
    temas: [...temasM.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}
export type DadosRelatorio = Awaited<ReturnType<typeof dadosRelatorio>>;

// Períodos fechados: a semana é de segunda a domingo; o mês é o mês anterior inteiro.
export function semanaAnterior(ref = hoje()) {
  const dow = new Date(ref + 'T12:00:00Z').getUTCDay(); // 0 = domingo
  const segundaAtual = addDias(ref, -((dow + 6) % 7));
  const ini = addDias(segundaAtual, -7); return { ini, fim: addDias(ini, 6), periodo: ini };
}
export function mesAnterior(ref = hoje()) {
  const d = new Date(ref.slice(0, 7) + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 1);
  const m = d.toISOString().slice(0, 7); const ultimo = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate();
  return { ini: m + '-01', fim: `${m}-${String(ultimo).padStart(2, '0')}`, periodo: m };
}

const pctVar = (a: number, b: number) => (b ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : 'sem base de comparação');

// Texto curto que vai no corpo da mensagem (e fica guardado no painel).
export function textoRelatorio(tipo: 'semana' | 'mes', d: DadosRelatorio) {
  const nome = tipo === 'semana' ? `Semana de ${dataBR(d.ini)} a ${dataBR(d.fim)}` : `Mês de ${mesExtenso(d.ini.slice(0, 7))}`;
  const l = [
    `${nome}`,
    `Vendas: ${brl(d.total)} em ${d.pedidos} pedidos (${pctVar(d.total, d.anterior)} sobre ${tipo === 'semana' ? 'a semana' : 'o mês'} anterior). Ticket médio ${brl(d.ticket)}.`,
    `Caixa: entraram ${brl(d.entradas)}, saíram ${brl(d.saidas)}, resultado ${brl(d.entradas - d.saidas)}.`,
    `Cobrança: recebido ${brl(d.recebido)} de parcelas; vencido em aberto ${brl(d.vencido)}.`,
  ];
  if (d.aPagarProxSemana) l.push(`A pagar nos próximos 7 dias: ${brl(d.aPagarProxSemana)}.`);
  if (d.topProd[0]) l.push(`Mais vendido: ${d.topProd[0][0]} (${d.topProd[0][1].q} un.).`);
  if (d.temas[0]) l.push(`Crítica que mais se repetiu: ${d.temas[0][0]} (${d.temas[0][1]}x).`);
  return l.join('\n');
}

// ---------- PDF ----------
// Fonte padrão do PDF (Helvetica, WinAnsi): troca caracteres fora do Latin-1 para não quebrar a geração.
const limpa = (s: string) => s.replace(/[→]/g, '->').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E -ÿ–—•]/g, '');

export async function pdfRelatorio(tipo: 'semana' | 'mes', d: DadosRelatorio, extra: { lojaNome: string; analiseIA?: string | null }) {
  const doc = await PDFDocument.create();
  doc.setTitle(limpa(`Relatório ${tipo === 'semana' ? 'semanal' : 'mensal'} · ${extra.lojaNome}`)); doc.setAuthor(limpa(extra.lojaNome)); doc.setLanguage('pt-BR'); doc.setCreator('Painel Eder Modas');
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 48; const tinta = rgb(0.1, 0.1, 0.09), cinza = rgb(0.38, 0.37, 0.35), linha = rgb(0.86, 0.84, 0.8), verde = rgb(0.13, 0.42, 0.26), verm = rgb(0.62, 0.15, 0.12);
  let pg: PDFPage = doc.addPage([W, H]); let y = H - M;
  const nova = () => { pg = doc.addPage([W, H]); y = H - M; };
  const precisa = (h: number) => { if (y - h < M) nova(); };
  const txt = (s: string, x: number, size = 10, font: PDFFont = f, color = tinta) => pg.drawText(limpa(s), { x, y, size, font, color });
  const quebra = (s: string, size: number, larg: number, font: PDFFont = f) => {
    const out: string[] = []; for (const par of limpa(s).split('\n')) { let cur = ''; for (const w of par.split(' ')) { const t = cur ? cur + ' ' + w : w; if (font.widthOfTextAtSize(t, size) > larg && cur) { out.push(cur); cur = w; } else cur = t; } out.push(cur); } return out;
  };
  const para = (s: string, size = 10, color = tinta) => { for (const l of quebra(s, size, W - 2 * M)) { precisa(size + 4); txt(l, M, size, f, color); y -= size + 4; } };
  const titulo = (s: string) => { precisa(34); y -= 10; txt(s, M, 13, fb); y -= 8; pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: linha }); y -= 16; };
  const tabela = (ls: [string, string][], vazio: string) => {
    if (!ls.length) return para(vazio, 10, cinza);
    for (const [a, b] of ls) { precisa(16); txt(a.length > 70 ? a.slice(0, 68) + '…' : a, M, 10); const w = f.widthOfTextAtSize(limpa(b), 10); txt(b, W - M - w, 10); y -= 16; }
  };

  // Cabeçalho: logo em vetor (largura 170 pt)
  { const [vx, vy, vw, vh] = LOGO_VIEWBOX; const esc = 170 / vw;
    for (const d of LOGO_PATHS) pg.drawSvgPath(d, { x: M - vx * esc, y: y + vy * esc, scale: esc, color: tinta });
    y -= vh * esc + 22; }
  txt(tipo === 'semana' ? 'Relatório semanal' : `Relatório mensal · ${mesExtenso(d.ini.slice(0, 7))}`, M, 22, fb); y -= 18;
  txt(`${dataBR(d.ini)} a ${dataBR(d.fim)} · gerado em ${dataBR(hoje())}`, M, 10, f, cinza); y -= 26;

  // Indicadores
  const kpis: [string, string, ReturnType<typeof rgb>?][] = [
    ['Vendas', brl(d.total)], ['Pedidos', String(d.pedidos)], ['Ticket médio', brl(d.ticket)], [`vs. ${tipo === 'semana' ? 'semana' : 'mês'} anterior`, pctVar(d.total, d.anterior)],
    ['Entradas no caixa', brl(d.entradas), verde], ['Saídas', brl(d.saidas), verm], ['Resultado', brl(d.entradas - d.saidas), d.entradas - d.saidas >= 0 ? verde : verm], ['Vencido em aberto', brl(d.vencido)],
  ];
  const cw = (W - 2 * M - 3 * 10) / 4;
  kpis.forEach(([k, v, c], i) => {
    const col = i % 4, x = M + col * (cw + 10); if (col === 0 && i) y -= 58;
    pg.drawRectangle({ x, y: y - 44, width: cw, height: 50, borderColor: linha, borderWidth: 0.8, color: rgb(1, 1, 1) });
    pg.drawText(limpa(k), { x: x + 8, y: y - 8, size: 8, font: f, color: cinza });
    pg.drawText(limpa(v), { x: x + 8, y: y - 30, size: 13, font: fb, color: c ?? tinta });
  });
  y -= 64;

  titulo('Vendas por canal'); tabela(d.canais.map(([k, v]) => [CANAL[k] ?? k, `${brl(v)}  ·  ${Math.round((v / Math.max(1, d.total)) * 100)}%`]), 'Sem vendas no período.');
  titulo('Produtos que mais venderam'); tabela(d.topProd.map(([n, r]) => [n, `${r.q} un.  ·  ${brl(r.v)}`]), 'Sem vendas no período.');
  titulo('Saídas por categoria'); tabela(d.saidasCat.map(([k, v]) => [k, brl(v)]), 'Sem saídas registradas.');
  titulo('Cobrança'); tabela([['Recebido de parcelas no período', brl(d.recebido)], ['Total vencido no fim do período', brl(d.vencido)], ['A pagar nos 7 dias seguintes', brl(d.aPagarProxSemana)]], '');
  titulo('Clientes'); para(`${d.mensagens} mensagens recebidas · ${d.elogios} elogios${d.notaMedia != null ? ` · nota média ${d.notaMedia.toFixed(1)} em ${d.avaliacoes} avaliações` : ''}.`, 10, cinza); y -= 4;
  tabela(d.temas.map(([t, n]) => [t, `${n} ${n === 1 ? 'vez' : 'vezes'}`]), 'Nenhuma crítica no período.');

  if (tipo === 'mes') {
    const c = (await abc(90)).filter((l) => l.receita > 0 || l.parado);
    titulo('Curva ABC (últimos 90 dias)');
    tabela(c.filter((l) => l.classe === 'A').slice(0, 8).map((l) => [`A · ${l.nome}`, `${brl(l.receita)}  ·  estoque dura ${l.coberturaDias ?? '–'} dias`]), 'Sem vendas para calcular a curva.');
    const par = c.filter((l) => l.parado).slice(0, 8);
    if (par.length) { y -= 4; para('Parados há 60 dias ou mais (com estoque):', 10, cinza); tabela(par.map((l) => [l.nome, `${l.estoque} peças`]), ''); }
  }
  if (extra.analiseIA) { titulo('Análise da IA'); para(extra.analiseIA); }

  const n = doc.getPageCount();
  doc.getPages().forEach((p, i) => p.drawText(`${limpa(extra.lojaNome)} · página ${i + 1} de ${n}`, { x: M, y: 24, size: 8, font: f, color: cinza }));
  return Buffer.from(await doc.save());
}

// ---------- Envio ----------
export type ConfigRelatorios = { semanal: boolean; mensal: boolean };
export async function configRelatorios(): Promise<ConfigRelatorios> {
  const [c] = await db.select().from(config).where(eq(config.chave, 'relatorios'));
  return { semanal: true, mensal: true, ...((c?.valor as Partial<ConfigRelatorios>) ?? {}) };
}
export const modeloRelatorio = () => (wa.waEnvio() && process.env.WA_TEMPLATE_RELATORIO) || '';

// Monta, guarda e envia. Idempotente: o mesmo período não é gerado duas vezes (a não ser com "forcar").
export async function gerarEEnviar(tipo: 'semana' | 'mes', opt: { forcar?: boolean; ref?: string } = {}) {
  const per = tipo === 'semana' ? semanaAnterior(opt.ref) : mesAnterior(opt.ref);
  const [ja] = await db.select({ id: relatorios.id }).from(relatorios).where(and(eq(relatorios.tipo, tipo), eq(relatorios.periodo, per.periodo)));
  if (ja && !opt.forcar) return { id: ja.id, novo: false, envios: [] as { nome: string; ok: boolean; erro?: string }[] };
  const d = await dadosRelatorio(per.ini, per.fim);
  const [lojaCfg] = await db.select().from(config).where(eq(config.chave, 'loja'));
  const lojaNome = (lojaCfg?.valor as { nome?: string } | undefined)?.nome || 'Eder Modas';
  // Se a IA (Cowork ou chave da API) já escreveu um resumo do período, ele entra no PDF.
  const [ia] = await db.select().from(resumos).where(and(eq(resumos.tipo, tipo), eq(resumos.fonte, 'ia'), gte(resumos.criadoEm, new Date(per.fim + 'T00:00:00-03:00')))).orderBy(desc(resumos.criadoEm)).limit(1);
  const texto = textoRelatorio(tipo, d);
  const pdf = await pdfRelatorio(tipo, d, { lojaNome, analiseIA: ia?.texto ?? null });
  const [r] = await db.insert(relatorios).values({ tipo, periodo: per.periodo, texto, pdf }).onConflictDoUpdate({ target: [relatorios.tipo, relatorios.periodo], set: { texto, pdf, criadoEm: new Date() } }).returning({ id: relatorios.id });

  const destinos = await db.select().from(usuarios).where(and(eq(usuarios.papel, 'dono'), eq(usuarios.ativo, true), sql`${usuarios.whatsapp} is not null`));
  const envios: { nome: string; ok: boolean; erro?: string }[] = [];
  const modelo = modeloRelatorio();
  if (!destinos.length) envios.push({ nome: '–', ok: false, erro: 'Nenhum dono com WhatsApp cadastrado em Configurações.' });
  else if (!modelo) envios.push({ nome: '–', ok: false, erro: 'Envio pelo WhatsApp não configurado (WA_TOKEN, WA_PHONE_ID e WA_TEMPLATE_RELATORIO).' });
  else {
    const nomeArq = `relatorio-${tipo === 'semana' ? 'semanal' : 'mensal'}-${per.periodo}.pdf`;
    let midia = '';
    try { midia = await wa.enviarMidia(pdf, nomeArq); } catch (e) { envios.push({ nome: '–', ok: false, erro: 'Falha ao subir o PDF: ' + (e as Error).message }); }
    if (midia) for (const u of destinos) {
      try {
        await wa.enviarModeloDocumento(u.whatsapp!, modelo, midia, nomeArq, [tipo === 'semana' ? `semana de ${dataBR(per.ini)} a ${dataBR(per.fim)}` : `mês de ${mesExtenso(per.periodo)}`, brl(d.total), brl(d.entradas - d.saidas)]);
        envios.push({ nome: u.nome, ok: true });
      } catch (e) { envios.push({ nome: u.nome, ok: false, erro: (e as Error).message }); }
    }
  }
  await db.update(relatorios).set({ enviadoPara: envios }).where(eq(relatorios.id, r.id));
  return { id: r.id, novo: true, envios };
}

// Rotina diária (cron da Vercel às 8h): segunda gera a semana; dia 1 gera o mês. Cada um só se estiver ligado.
export async function rotinaDiaria(ref = hoje()) {
  const c = await configRelatorios(); const feitos: string[] = [];
  const vencidos = await cancelarPedidosVencidos(); if (vencidos) feitos.push(`pedidos-vencidos:${vencidos}`);
  const dow = new Date(ref + 'T12:00:00Z').getUTCDay();
  if (c.semanal && dow === 1) { const r = await gerarEEnviar('semana', { ref }); feitos.push(`semana:${r.novo ? 'enviado' : 'já existia'}`); }
  if (c.mensal && ref.endsWith('-01')) { const r = await gerarEEnviar('mes', { ref }); feitos.push(`mes:${r.novo ? 'enviado' : 'já existia'}`); }
  return feitos;
}
