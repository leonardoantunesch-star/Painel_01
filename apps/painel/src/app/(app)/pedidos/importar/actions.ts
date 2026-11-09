'use server';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { revalidatePath } from 'next/cache';
import { db, pedidos, lancamentos, importacoes, config, mp, hoje, addDias } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';
import { lerCsv, valorBR, dataBR } from '@/lib/csv';
import { sincronizarML } from '@/lib/mercadolivre';

const MAX = 3 * 1024 * 1024;
async function arquivo(fd: FormData) {
  const f = fd.get('arquivo');
  if (!(f instanceof File) || !f.size) throw new Error('Escolha o arquivo do extrato (CSV).');
  if (f.size > MAX) throw new Error('O arquivo passa de 3 MB. Exporte um período menor.');
  if (!/\.(csv|txt)$/i.test(f.name)) throw new Error('Use o arquivo em CSV (na maquininha ou no marketplace, procure "exportar extrato" em CSV).');
  return { nome: f.name.slice(0, 120), linhas: lerCsv(await f.text()) };
}

export async function previa(_: unknown, fd: FormData) {
  await exigir('importar');
  try {
    const { linhas } = await arquivo(fd);
    if (linhas.length < 2) return { erro: 'O arquivo não tem linhas de venda.', colunas: [] as string[], exemplos: [] as string[][], salvo: null };
    const origem = String(fd.get('origem') || '');
    const [c] = await db.select().from(config).where(eq(config.chave, 'importar:' + origem));
    return { erro: '', colunas: linhas[0], exemplos: linhas.slice(1, 6), salvo: (c?.valor as Record<string, string>) ?? null };
  } catch (e) { return { erro: (e as Error).message, colunas: [], exemplos: [], salvo: null }; }
}

const Mapa = z.object({ origem: z.string().trim().min(2).max(40), canal: z.enum(['maquininha', 'marketplace']), data: z.string(), valor: z.string(), id: z.string(), descricao: z.string().optional(), taxa: z.string().optional() });

// Cada linha vira um pedido pago (para os relatórios de vendas) e uma entrada no caixa pelo valor líquido.
// A taxa, se houver coluna, vira saída. Linhas já importadas (mesmo identificador) são ignoradas.
export async function importar(_: unknown, fd: FormData) {
  const u = await exigir('importar');
  const p = Mapa.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: 'Escolha as colunas de data, valor e identificador.', ok: '' };
  try {
    const { nome, linhas } = await arquivo(fd);
    const cab = linhas[0]; const ix = (n?: string) => (n ? cab.indexOf(n) : -1);
    const iD = ix(p.data.data), iV = ix(p.data.valor), iId = ix(p.data.id), iDesc = ix(p.data.descricao), iT = ix(p.data.taxa);
    if (iD < 0 || iV < 0 || iId < 0) return { erro: 'Colunas não encontradas no arquivo.', ok: '' };
    let novas = 0, ignoradas = 0;
    for (const l of linhas.slice(1)) {
      const data = dataBR(l[iD] ?? ''), valor = valorBR(l[iV] ?? ''), ext = (l[iId] ?? '').slice(0, 80);
      if (!data || valor === null || valor <= 0 || !ext) { ignoradas++; continue; }
      const taxa = iT >= 0 ? Math.abs(valorBR(l[iT] ?? '') ?? 0) : 0;
      const desc = (iDesc >= 0 ? l[iDesc] : '') || `Venda ${p.data.origem}`;
      const feito = await db.transaction(async (tx) => {
        const ped = await tx.insert(pedidos).values({ codigo: 'IM' + randomBytes(5).toString('hex').toUpperCase(), canal: p.data.canal, externoId: `${p.data.origem}:${ext}`, itens: [{ produtoId: 0, nome: desc.slice(0, 120), tamanho: '-', qtd: 1, preco: valor }], total: valor, pagamento: 'cartao', status: 'entregue', criadoEm: new Date(data + 'T12:00:00-03:00'), pagoEm: new Date(data + 'T12:00:00-03:00') }).onConflictDoNothing().returning({ id: pedidos.id });
        if (!ped.length) return false;
        await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: p.data.canal === 'maquininha' ? 'Vendas maquininha' : 'Vendas marketplace', descricao: `${p.data.origem}: ${desc}`.slice(0, 120), valor, data, pedidoId: ped[0].id, criadoPor: u.id });
        if (taxa > 0) await tx.insert(lancamentos).values({ tipo: 'saida', categoria: 'Taxas', descricao: `Taxa ${p.data.origem} (${ext})`.slice(0, 120), valor: taxa, data, pedidoId: ped[0].id, criadoPor: u.id });
        return true;
      });
      feito ? novas++ : ignoradas++;
    }
    await db.insert(importacoes).values({ origem: p.data.origem, arquivo: nome, linhas: linhas.length - 1, novas, feitaPor: u.id });
    const mapa = { data: p.data.data, valor: p.data.valor, id: p.data.id, descricao: p.data.descricao ?? '', taxa: p.data.taxa ?? '', canal: p.data.canal };
    await db.insert(config).values({ chave: 'importar:' + p.data.origem, valor: mapa }).onConflictDoUpdate({ target: config.chave, set: { valor: mapa } });
    revalidatePath('/pedidos'); revalidatePath('/caixa');
    return { erro: '', ok: `${novas} ${novas === 1 ? 'venda importada' : 'vendas importadas'}. ${ignoradas} ${ignoradas === 1 ? 'linha ignorada' : 'linhas ignoradas'} (já importada, sem valor ou sem data).` };
  } catch (e) { return { erro: (e as Error).message, ok: '' }; }
}

// Puxa direto da API do Mercado Pago as vendas aprovadas (maquininha Point e links/QR de pagamento).
// Pedidos da loja online (EM...) e parcelas pagas pela área do cliente (PC...) já entram sozinhos e são ignorados aqui.
export async function sincronizarMP(_: unknown, fd: FormData) {
  const u = await exigir('importar');
  if (!mp.mpLigado()) return { erro: 'Mercado Pago não configurado no painel (MP_ACCESS_TOKEN).', ok: '' };
  const dias = Math.min(90, Math.max(1, Number(fd.get('dias')) || 30));
  let lista;
  try { lista = await mp.buscarAprovados(addDias(hoje(), -dias), hoje()); } catch (e) { return { erro: 'O Mercado Pago não respondeu: ' + (e as Error).message, ok: '' }; }
  let novas = 0, ignoradas = 0, doML = 0;
  for (const p of lista) {
    if (p.mercadoLivre) { doML++; continue; }
    if (/^(EM|PC)\d+$/.test(p.referencia) || p.valor <= 0) { ignoradas++; continue; }
    const canal = p.ponto ? 'maquininha' as const : 'whatsapp' as const;
    const desc = p.ponto ? `Maquininha Point (${p.tipo === 'debit_card' ? 'débito' : p.tipo === 'credit_card' ? 'crédito' : p.tipo})` : `Link ou QR Mercado Pago${p.descricao ? ': ' + p.descricao : ''}`;
    const ok = await db.transaction(async (tx) => {
      const ped = await tx.insert(pedidos).values({ codigo: 'MP' + p.id.slice(-10), canal, externoId: 'mp:' + p.id, itens: [{ produtoId: 0, nome: desc.slice(0, 120), tamanho: '-', qtd: 1, preco: p.valor }], total: p.valor, pagamento: p.tipo === 'bank_transfer' || p.tipo === 'pix' ? 'pix' : 'cartao', status: 'entregue', criadoEm: new Date(p.data + 'T12:00:00-03:00'), pagoEm: new Date(p.data + 'T12:00:00-03:00') }).onConflictDoNothing().returning({ id: pedidos.id });
      if (!ped.length) return false;
      await tx.insert(lancamentos).values({ tipo: 'entrada', categoria: p.ponto ? 'Vendas maquininha' : 'Vendas', descricao: desc.slice(0, 120), valor: p.valor, data: p.data, pedidoId: ped[0].id, criadoPor: u.id });
      if (p.taxa > 0) await tx.insert(lancamentos).values({ tipo: 'saida', categoria: 'Taxas', descricao: `Taxa Mercado Pago (${p.id})`, valor: p.taxa, data: p.data, pedidoId: ped[0].id, criadoPor: u.id });
      return true;
    });
    ok ? novas++ : ignoradas++;
  }
  await db.insert(importacoes).values({ origem: 'Mercado Pago (API)', arquivo: `últimos ${dias} dias`, linhas: lista.length, novas, feitaPor: u.id });
  revalidatePath('/pedidos'); revalidatePath('/caixa'); revalidatePath('/pedidos/importar');
  return { erro: '', ok: `${novas} ${novas === 1 ? 'venda nova' : 'vendas novas'} do Mercado Pago. ${ignoradas} já estavam no sistema.${doML ? ` ${doML} ${doML === 1 ? 'é venda' : 'são vendas'} do Mercado Livre e ${doML === 1 ? 'entra' : 'entram'} pela conexão do Mercado Livre, com a tarifa certa.` : ''}` };
}

// Vendas pagas do Mercado Livre (precisa da conta conectada em Configurações).
export async function sincronizarMLAcao(_: unknown, fd: FormData) {
  const u = await exigir('importar');
  const dias = Math.min(90, Math.max(1, Number(fd.get('dias')) || 30));
  try {
    const r = await sincronizarML(u.id, dias);
    revalidatePath('/pedidos'); revalidatePath('/caixa'); revalidatePath('/pedidos/importar'); revalidatePath('/produtos');
    return { erro: '', ok: `${r.novas} ${r.novas === 1 ? 'venda nova' : 'vendas novas'} do Mercado Livre (${r.total - r.novas} já estavam no sistema).${r.ligadas ? ` ${r.ligadas} ${r.ligadas === 1 ? 'peça baixou' : 'peças baixaram'} do estoque pelo SKU.` : ''}` };
  } catch (e) { return { erro: 'O Mercado Livre não respondeu: ' + (e as Error).message, ok: '' }; }
}
