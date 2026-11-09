'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

// Menu do celular: abre e fecha pelo botão, fecha com Esc, ao tocar fora ou ao escolher um link.
export function MenuCelular({ cats, temOferta }: { cats: string[]; temOferta: boolean }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const path = usePathname(); const busca = useSearchParams().toString();
  useEffect(() => setAberto(false), [path, busca]);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); botao.current?.focus(); } };
    const fora = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('keydown', esc); document.addEventListener('pointerdown', fora);
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('pointerdown', fora); };
  }, [aberto]);
  const fechar = () => setAberto(false);
  return (
    <div className="menu-mob" ref={ref}>
      <button ref={botao} type="button" className="menu-bt" aria-expanded={aberto} aria-controls="menu-celular" onClick={() => setAberto(!aberto)}>
        <span className="sr">{aberto ? 'Fechar menu' : 'Abrir menu'}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">{aberto ? <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" fill="none" /> : <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.6" fill="none" />}</svg>
      </button>
      <nav id="menu-celular" aria-label="Menu do celular" hidden={!aberto}><ul>
        <li><Link href="/#produtos" onClick={fechar}>Todas as peças</Link></li>
        {cats.map((c) => <li key={c}><Link href={`/?c=${encodeURIComponent(c)}#produtos`} onClick={fechar}>{c}</Link></li>)}
        {temOferta && <li><Link href="/?c=Ofertas#produtos" onClick={fechar}>Ofertas</Link></li>}
        <li><Link href="/conta" onClick={fechar}>Minha conta</Link></li>
      </ul></nav>
    </div>
  );
}
