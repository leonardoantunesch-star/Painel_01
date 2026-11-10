import { z } from 'zod';
import { db, produtos } from '@eder/db';
import { and, eq } from 'drizzle-orm';
import { dentroDoLimite } from '@/lib/dados';
import { cotarFrete } from '@/lib/frete';
const Entrada = z.object({ cep: z.string().regex(/^\d{8}$/), itens: z.array(z.object({ produtoId: z.number().int().positive(), qtd: z.number().int().min(1).max(10) })).min(1).max(30) });
export async function POST(req: Request) {
  const entrada = Entrada.safeParse(await req.json().catch(() => null));
  if (!entrada.success) return Response.json({ erro: 'Confira o CEP e os itens da sacola.' }, { status: 400 });
  if (!await dentroDoLimite('frete', 20, 15)) return Response.json({ erro: 'Aguarde um pouco antes de consultar novamente.' }, { status: 429 });
  try {
    const itens = [];
    for (const item of entrada.data.itens) {
      const [p] = await db.select().from(produtos).where(and(eq(produtos.id, item.produtoId), eq(produtos.ativo, true)));
      if (!p) return Response.json({ erro: 'Atualize os itens da sacola.' }, { status: 400 });
      itens.push({ produtoId: p.id, categoria: p.categoria, preco: p.precoPromo ?? p.preco, qtd: item.qtd });
    }
    const opcoes = await cotarFrete(entrada.data.cep, itens);
    return Response.json({ opcoes, erro: opcoes.length ? undefined : 'Não encontramos entrega para esse CEP. Fale com a loja.' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('Frete:', (e as Error).message);
    return Response.json({ erro: 'Não foi possível consultar o frete agora. Tente novamente ou fale com a loja.' }, { status: 503 });
  }
}
