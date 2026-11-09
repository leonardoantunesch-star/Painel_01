import { db, relatorios } from '@eder/db';
import { eq } from 'drizzle-orm';
import { usuarioAtual, PODE } from '@/lib/auth';

// Download do PDF de um relatório já gerado. Só para quem tem acesso à diretoria.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await usuarioAtual(); if (!u || !PODE.diretoria.includes(u.papel)) return new Response('não autorizado', { status: 401 });
  const id = Number((await params).id); if (!Number.isInteger(id) || id <= 0) return new Response('não encontrado', { status: 404 });
  const [r] = await db.select().from(relatorios).where(eq(relatorios.id, id));
  if (!r?.pdf) return new Response('não encontrado', { status: 404 });
  return new Response(new Uint8Array(r.pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="relatorio-${r.tipo === 'semana' ? 'semanal' : 'mensal'}-${r.periodo}.pdf"`, 'Cache-Control': 'private, no-store' } });
}
