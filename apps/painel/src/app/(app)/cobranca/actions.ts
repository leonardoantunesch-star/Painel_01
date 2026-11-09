'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { db, contas, clientes, etapaDe, mensagemPadrao, brl, dataBR, difDias, hoje, type RegistroCobranca } from '@eder/db';
import { eq } from 'drizzle-orm';
import { exigir } from '@/lib/auth';
import { loja } from '@/lib/dados';
import { textoCobranca } from '@/lib/ia';
import { enviarModelo, waModeloCobranca } from '@/lib/whatsapp';

const Pedido = z.object({ id: z.number().int().positive(), canal: z.enum(['whatsapp', 'email']) });

export async function gerarCobranca(id: number, canal: 'whatsapp' | 'email') {
  await exigir('cobranca');
  const p = Pedido.parse({ id, canal });
  const [c] = await db.select().from(contas).where(eq(contas.id, p.id));
  if (!c || c.tipo !== 'receber' || c.pagoEm) return { erro: 'Conta não encontrada ou já paga.' };
  const [cli] = c.clienteId ? await db.select().from(clientes).where(eq(clientes.id, c.clienteId)) : [];
  const l = await loja(); const et = etapaDe(c.vencimento);
  if (!et) return { erro: 'Esta conta ainda não está na régua (vence em mais de 3 dias).' };
  if (c.rascunho && c.rascunho.etapa === et.id) {
    const r = c.rascunho;
    return { erro: '', etapa: et.nome, fonte: 'cowork', assunto: p.canal === 'email' ? r.emailAssunto : '', texto: p.canal === 'email' ? r.emailTexto : r.whatsapp, telefone: cli?.telefone ?? '', email: cli?.email ?? '', modelo: !!waModeloCobranca() && !!cli?.telefone };
  }
  const dados = { cliente: cli?.nome?.replace(' (exemplo)', '') ?? 'cliente', valor: c.valor, vencimento: c.vencimento, loja: l.nome, pix: l.pix || undefined, descricao: c.descricao };
  const ia = await textoCobranca(et.tom, p.canal, { cliente: dados.cliente, valor: brl(c.valor), vencimento: dataBR(c.vencimento), dias: difDias(hoje(), c.vencimento), descricao: c.descricao, loja: l.nome, pix: l.pix || undefined });
  const msg = ia ?? mensagemPadrao(et, p.canal, dados);
  return { erro: '', etapa: et.nome, fonte: ia ? 'ia' : 'regras', assunto: msg.assunto, texto: msg.texto, telefone: cli?.telefone ?? '', email: cli?.email ?? '', modelo: !!waModeloCobranca() && !!cli?.telefone };
}

export async function registrarCobranca(id: number, canal: 'whatsapp' | 'email', etapa: string) {
  const u = await exigir('cobranca');
  const p = Pedido.parse({ id, canal });
  const [c] = await db.select().from(contas).where(eq(contas.id, p.id)); if (!c) return;
  const reg: RegistroCobranca = { em: new Date().toISOString(), canal: p.canal, etapa: String(etapa).slice(0, 40), por: u.nome };
  await db.update(contas).set({ cobrancas: [...c.cobrancas, reg] }).where(eq(contas.id, p.id));
  revalidatePath('/cobranca');
}

// Envio pelo WhatsApp Business com o modelo de cobrança aprovado pela Meta (nome, valor e vencimento).
export async function enviarModeloCobranca(id: number): Promise<{ erro: string; ok: string }> {
  const u = await exigir('cobranca');
  const [c] = await db.select().from(contas).where(eq(contas.id, z.number().int().parse(id)));
  if (!c || c.tipo !== 'receber' || c.pagoEm || !c.clienteId) return { erro: 'Conta não encontrada.', ok: '' };
  const [cli] = await db.select().from(clientes).where(eq(clientes.id, c.clienteId));
  if (!cli?.telefone || !waModeloCobranca()) return { erro: 'Cliente sem telefone ou modelo não configurado.', ok: '' };
  const et = etapaDe(c.vencimento);
  try { await enviarModelo(cli.telefone, cli.nome.split(' ')[0], brl(c.valor), dataBR(c.vencimento)); } catch (e) { return { erro: 'O WhatsApp recusou: ' + (e as Error).message, ok: '' }; }
  await db.update(contas).set({ cobrancas: [...c.cobrancas, { em: new Date().toISOString(), canal: 'whatsapp', etapa: (et?.nome ?? '') + ' (modelo)', por: u.nome }] }).where(eq(contas.id, c.id));
  revalidatePath('/cobranca'); return { erro: '', ok: 'Enviado pelo WhatsApp Business.' };
}
