import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Primeira barreira: sem sessão válida, só a tela de login abre. As páginas conferem o papel de novo no servidor.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/login')) return NextResponse.next();
  const t = req.cookies.get('eder_sessao')?.value;
  const s = process.env.SESSION_SECRET;
  if (t && s && s.length >= 32) {
    try { await jwtVerify(t, new TextEncoder().encode(s), { algorithms: ['HS256'] }); return NextResponse.next(); } catch {}
  }
  const url = req.nextUrl.clone(); url.pathname = '/login'; url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/((?!_next/|fonts/|vitrine/|img/|produtos/|api/whatsapp/|api/cron/|pwa/|manifest.webmanifest|apple-icon|favicon|icon).*)'] };
