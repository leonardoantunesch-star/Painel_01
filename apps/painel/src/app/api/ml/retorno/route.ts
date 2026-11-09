import { cookies } from 'next/headers';
import { timingSafeEqual } from 'crypto';
import { ml } from '@eder/db';
import { usuarioAtual } from '@/lib/auth';
import { salvarConexaoML } from '@/lib/mercadolivre';

// Volta do Mercado Livre depois que o dono autoriza. Confere o state (contra CSRF) antes de trocar o código.
export async function GET(req: Request) {
  const u = await usuarioAtual(); if (u?.papel !== 'dono') return new Response('não autorizado', { status: 401 });
  const url = new URL(req.url); const jar = await cookies(); const c = jar.get('eder_ml')?.value ?? ''; jar.delete({ name: 'eder_ml', path: '/api/ml' });
  const [state, verifier] = c.split('.'); const recebido = url.searchParams.get('state') ?? ''; const code = url.searchParams.get('code') ?? '';
  const ok = state && verifier && code && recebido.length === state.length && timingSafeEqual(Buffer.from(recebido), Buffer.from(state));
  if (!ok) return Response.redirect(new URL('/config?ml=erro', req.url), 303);
  try {
    const t = await ml.trocarCodigo(code, verifier);
    await salvarConexaoML(t, await ml.apelido(t.access).catch(() => ''));
    return Response.redirect(new URL('/config?ml=ok', req.url), 303);
  } catch (e) { console.error('ml retorno', (e as Error).message); return Response.redirect(new URL('/config?ml=erro', req.url), 303); }
}
