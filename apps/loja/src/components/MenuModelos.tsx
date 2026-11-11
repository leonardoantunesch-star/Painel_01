'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
export type GrupoMenu = { nome: string; href: string; modelos: { nome: string; href: string; imagem: string }[] };
export function MenuModelos({ grupos, movel = false, navegar }: { grupos: GrupoMenu[]; movel?: boolean; navegar?: () => void }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const raiz = useRef<HTMLElement>(null);
  const gatilho = useRef<HTMLButtonElement | null>(null);
  const fechamento = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manterAberto = () => { if (fechamento.current !== null) clearTimeout(fechamento.current); fechamento.current = null; };
  const agendarFechamento = () => { manterAberto(); fechamento.current = setTimeout(() => { setAberto(null); fechamento.current = null; }, 300); };
  useEffect(() => manterAberto, []);
  const grupo = grupos.find(g => g.nome === aberto);
  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(null); gatilho.current?.focus(); } };
    const resize = () => { if (window.innerWidth <= 1080) setAberto(null); };
    document.addEventListener('keydown', fechar); window.addEventListener('resize', resize);
    return () => { document.removeEventListener('keydown', fechar); window.removeEventListener('resize', resize); };
  }, [aberto]);
  const sair = () => { setAberto(null); navegar?.(); };
  const fotos = (g: GrupoMenu) => <div className="menu-modelos-fotos">{g.modelos.map(m => <Link key={m.href} href={m.href} onClick={sair}><img src={m.imagem} alt={m.nome} width={320} height={400} loading="lazy" /><span>{m.nome}</span></Link>)}</div>;
  if (movel) return <nav className="menu-modelos-movel" aria-label="Categorias e modelos">{grupos.map(g => <details key={g.nome}><summary>{g.nome}</summary><Link className="menu-ver-categoria" href={g.href} onClick={sair}>Ver tudo em {g.nome}</Link>{fotos(g)}</details>)}</nav>;
  return <nav ref={raiz} className="nav-d menu-modelos" aria-label="Categorias e modelos" onMouseEnter={manterAberto} onMouseLeave={agendarFechamento} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAberto(null); }}>
    <ul>{grupos.map(g => <li key={g.nome}><button type="button" aria-expanded={aberto === g.nome} aria-controls="menu-modelos-painel" onMouseEnter={e => { manterAberto(); gatilho.current = e.currentTarget; setAberto(g.nome); }} onClick={e => { manterAberto(); gatilho.current = e.currentTarget; setAberto(g.nome); }}>{g.nome}</button></li>)}</ul>
    {grupo && <><button className="menu-modelos-fundo" type="button" tabIndex={-1} aria-label="Fechar categorias" onMouseEnter={agendarFechamento} onClick={() => setAberto(null)} /><div className="menu-modelos-painel" id="menu-modelos-painel" aria-label={`Modelos de ${grupo.nome}`} onMouseEnter={manterAberto} onMouseLeave={agendarFechamento}>
      <div className="menu-modelos-lateral"><strong>{grupo.nome}</strong><Link href={grupo.href} onClick={sair}>Ver todos os modelos</Link>{grupos.filter(g => g.nome !== grupo.nome).map(g => <button key={g.nome} type="button" onMouseEnter={() => setAberto(g.nome)} onClick={() => setAberto(g.nome)}>{g.nome}</button>)}<Link href="/?todas=1" onClick={sair}>Coleção completa</Link></div>
      <div className="menu-modelos-conteudo">{fotos(grupo)}<button className="menu-modelos-fechar" type="button" onClick={() => { setAberto(null); gatilho.current?.focus(); }} aria-label="Fechar modelos">×</button></div>
    </div></>}
  </nav>;
}
