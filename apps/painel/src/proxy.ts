import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Primeira barreira: sem sessão válida, só a tela de login abre. As páginas conferem o papel de novo no servidor.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/login')) return NextResponse.next();
  const t = req.cookies.get('eder_sessao_v2')?.value;
  const s = process.env.SESSION_SECRET;
  if (t && s && s.length >= 32) {
    try {
      await jwtVerify(t, new TextEncoder().encode(s), { algorithms: ['HS256'] });
      const documento = req.method === 'GET' && (req.headers.get('sec-fetch-dest') === 'document' || req.headers.get('sec-fetch-mode') === 'navigate');
      const ingresso = req.cookies.get('eder_entrada_v2')?.value === t;
      if (!documento || ingresso) {
        const resposta = NextResponse.next();
        resposta.headers.set('Cache-Control', 'private, no-store');
        if (ingresso) resposta.cookies.delete('eder_entrada_v2');
        return resposta;
      }
    } catch {}
  }
  const url = req.nextUrl.clone(); url.pathname = '/login'; url.search = '';
  const resposta = NextResponse.redirect(url);
  resposta.cookies.delete('eder_sessao_v2');
  resposta.cookies.delete('eder_sessao');
  resposta.cookies.delete('eder_entrada_v2');
  resposta.headers.set('Cache-Control', 'private, no-store');
  return resposta;
}

export const config = { matcher: ['/((?!_next/|fonts/|vitrine/|img/|produtos/|api/whatsapp/|api/cron/|pwa/|manifest.webmanifest|apple-icon|favicon|icon).*)'] };
