'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

// Barra do topo, no estilo da Heel: faixa de avisos, marca, categorias, Ofertas, busca, conta e sacola.
// Fica presa no alto da página (não acompanha a rolagem). No celular, as categorias abrem numa gaveta lateral.
type Props = { cats: string[]; temOferta: boolean; avisos: string[]; marca: React.ReactNode; marcaMenu: React.ReactNode; sacola: React.ReactNode };

export function Cabecalho({ cats, temOferta, avisos, marca, marcaMenu, sacola }: Props) {
  const path = usePathname(); const qs = useSearchParams(); const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [busca, setBusca] = useState(false);
  const [termo, setTermo] = useState(qs.get('q') ?? '');
  const [aviso, setAviso] = useState(0);
  const botaoMenu = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const cat = qs.get('c');
  const qsTxt = qs.toString();
  useEffect(() => { setMenu(false); setBusca(false); }, [path, qsTxt]);
  useEffect(() => { setTermo(qs.get('q') ?? ''); }, [qsTxt]);
  // Avisos trocam sozinhos (como na Heel); com "menos movimento" ligado no aparelho, fica parado no primeiro.
  useEffect(() => {
    if (avisos.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setAviso((n) => (n + 1) % avisos.length), 5000);
    return () => clearInterval(t);
  }, [avisos.length]);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenu(false); botaoMenu.current?.focus(); }
      if (e.key === 'Tab') {
        const itens = painel.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])');
        if (!itens?.length) return;
        const primeiro = itens[0], ultimo = itens[itens.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
      }
    };
    document.addEventListener('keydown', esc); document.body.classList.add('travado');
    return () => { document.removeEventListener('keydown', esc); document.body.classList.remove('travado'); };
  }, [menu]);

  const links = [
    { href: '/?c=Novidades', nome: 'Novidades', ativo: cat === 'Novidades' },
    ...cats.map((c) => ({ href: `/?c=${encodeURIComponent(c)}`, nome: c, ativo: cat === c })),
    ...(temOferta ? [{ href: '/?c=Ofertas', nome: 'Ofertas', ativo: cat === 'Ofertas' }] : []),
  ];
  const buscar = (e: React.FormEvent) => { e.preventDefault(); const t = termo.trim(); router.push(t ? `/?q=${encodeURIComponent(t)}` : '/?todas=1'); };

  return (
    <header className="hd">
      {avisos.length > 0 && <div className="faixa-topo"><p aria-live="polite">{avisos[aviso % avisos.length]}</p></div>}
      {/* Marca no centro, busca à esquerda, conta e sacola à direita; as categorias numa linha embaixo. */}
      <div className="hd-bar">
        <div className="hd-esq">
          <button ref={botaoMenu} type="button" className="hd-ico hd-menu" aria-expanded={menu} aria-controls="gaveta-menu" onClick={() => setMenu(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg><span className="sr">Abrir menu</span>
          </button>
          <button type="button" className="hd-ico" aria-expanded={busca} aria-controls="hd-busca" onClick={() => setBusca((v) => !v)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg><span className="sr">Buscar</span>
          </button>
        </div>
        <Link className="logo" href="/">{marca}</Link>
        <div className="acoes">
          <Link className="hd-ico" href="/conta"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg><span className="sr">Minha conta</span></Link>
          {sacola}
        </div>
      </div>
      <nav className="nav-d" aria-label="Categorias"><ul>{links.map((l) => <li key={l.href}><Link href={l.href} aria-current={l.ativo ? 'page' : undefined}>{l.nome}</Link></li>)}</ul></nav>
      {busca && (
        <form id="hd-busca" className="hd-busca" role="search" onSubmit={buscar}>
          <label className="sr" htmlFor="hd-termo">Buscar peças</label>
          <input id="hd-termo" type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="O que você procura? Ex.: polo, regata, preta" autoFocus autoComplete="off" />
          <button className="btn" type="submit">Buscar</button>
        </form>
      )}
      {menu && (
        <div className="gaveta" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="gaveta-fundo" aria-label="Fechar menu" tabIndex={-1} onClick={() => { setMenu(false); botaoMenu.current?.focus(); }} />
          <div ref={painel} className="gaveta-painel" id="gaveta-menu">
            <div className="gaveta-topo">{marcaMenu}<button type="button" className="hd-ico" onClick={() => { setMenu(false); botaoMenu.current?.focus(); }} autoFocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg><span className="sr">Fechar menu</span></button></div>
            <nav aria-label="Menu do celular"><ul>
              <li><Link href="/?todas=1" onClick={() => setMenu(false)}>Todas as peças</Link></li>
              {links.map((l) => <li key={l.href}><Link href={l.href} aria-current={l.ativo ? 'page' : undefined} onClick={() => setMenu(false)}>{l.nome}</Link></li>)}
              <li><Link href="/conta" onClick={() => setMenu(false)}>Minha conta</Link></li>
              <li><Link href="/sacola" onClick={() => setMenu(false)}>Sacola</Link></li>
            </ul></nav>
          </div>
        </div>
      )}
    </header>
  );
}
