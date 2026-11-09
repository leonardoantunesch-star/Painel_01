import { db, imagens } from '@eder/db';
import { eq } from 'drizzle-orm';

// Foto de produto. Cada envio gera um id novo, então a imagem nunca muda e pode ficar em cache por 1 ano.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return new Response('Não encontrada', { status: 404 });
  const [i] = await db.select({ dados: imagens.dados }).from(imagens).where(eq(imagens.id, id));
  if (!i) return new Response('Não encontrada', { status: 404 });
  return new Response(new Uint8Array(i.dados), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
}
