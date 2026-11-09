import { cookies } from 'next/headers';
import { ml } from '@eder/db';
import { usuarioAtual } from '@/lib/auth';

// Começa a conexão com o Mercado Livre (só o dono). Guarda state e verificador PKCE num cookie de 10 minutos.
export async function GET(req: Request) {
  const u = await usuarioAtual(); if (u?.papel !== 'dono') return new Response('não autorizado', { status: 401 });
  if (!ml.mlConfigurado()) return Response.redirect(new URL('/config?ml=sem-config', req.url), 303);
  const o = ml.inicioOAuth();
  (await cookies()).set('eder_ml', `${o.state}.${o.verifier}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/ml', maxAge: 600 });
  return Response.redirect(o.url, 303);
}
