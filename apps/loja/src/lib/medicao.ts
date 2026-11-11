export function idAnalytics(valor?: string) {
  return valor && /^G-[A-Z0-9]{4,20}$/.test(valor) ? valor : '';
}

export function paginaPublicaParaMedicao(pathname: string) {
  if (pathname === '/') return '/';
  if (/^\/produto\/[a-z0-9-]+$/.test(pathname)) return '/produto';
  return null;
}
