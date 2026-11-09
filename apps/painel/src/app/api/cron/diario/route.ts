import { timingSafeEqual } from 'crypto';
import { rotinaDiaria } from '@/lib/relatorios';
import { conexaoML, sincronizarML } from '@/lib/mercadolivre';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Também busca as vendas do dia no Mercado Livre, se a conta estiver conectada.
// Chamado pelo cron da Vercel (vercel.json) todo dia às 8h de Brasília, com "Authorization: Bearer CRON_SECRET".
export async function GET(req: Request) {
  const s = process.env.CRON_SECRET || ''; const h = req.headers.get('authorization') || '';
  const a = Buffer.from(h), b = Buffer.from(`Bearer ${s}`);
  if (s.length < 16 || a.length !== b.length || !timingSafeEqual(a, b)) return new Response('não autorizado', { status: 401 });
  const feitos: string[] = [];
  // Mercado Livre antes, para o relatório já contar as vendas de ontem.
  try { if (await conexaoML()) { const r = await sincronizarML(null); feitos.push(`ml:${r.novas}`); } } catch (e) { console.error('ml cron', (e as Error).message); feitos.push('ml:erro'); }
  try { feitos.push(...(await rotinaDiaria())); return Response.json({ ok: true, feitos }); }
  catch (e) { console.error('relatorios', e); return Response.json({ ok: false, feitos }, { status: 500 }); }
}
