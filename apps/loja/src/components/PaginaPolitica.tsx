import Link from 'next/link';

export function PaginaPolitica({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <article className="wrap legal pagina-politica">
    <h1>{titulo}</h1>
    {children}
    <nav aria-label="Políticas da loja" className="politicas-links">
      <Link href="/privacidade">Privacidade</Link>
      <Link href="/termos">Termos de uso</Link>
      <Link href="/trocas">Trocas, cancelamento e reembolso</Link>
      <Link href="/privacidade/solicitacoes">Direitos sobre seus dados</Link>
    </nav>
  </article>;
}
