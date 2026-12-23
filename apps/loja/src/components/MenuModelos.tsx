'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
type SecaoMenu = { nome: string; href: string; modelos: { nome: string; href: string; imagem: string }[] };
export type GrupoMenu = SecaoMenu & { subdivisoes?: SecaoMenu[] };
export function MenuModelos({ grupos, movel = false, navegar }: { grupos: GrupoMenu[]; movel?: boolean; navegar?: () => void }) {
  const router = useRouter();
  const [teclado, setTeclado] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [subdivisao, setSubdivisao] = useState<string | null>(null);
  useEffect(() => setSubdivisao(null), [aberto]);
  const painel = useRef<HTMLDivElement>(null);
  // Mouse: o menu fica aberto enquanto o cursor estiver nas categorias ou no painel branco.
  // As pequenas esperas evitam fechar num deslize e trocar de categoria quando o cursor só passa por cima a caminho do painel.
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const agendar = (nome: string | null, ms: number) => { clearTimeout(espera.current); espera.current = setTimeout(() => { setTeclado(false); setAberto(nome); }, ms); };
  const cancelar = () => clearTimeout(espera.current);
  useEffect(() => () => clearTimeout(espera.current), []);
  const gatilho = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (teclado && aberto) painel.current?.querySelector<HTMLElement>('a[href]')?.focus();
  }, [teclado, aberto]);
  const grupo = grupos.find(g => g.nome === aberto);
  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(null); if (teclado) gatilho.current?.focus(); } };
    const resize = () => { if (window.innerWidth <= 1080) setAberto(null); };
    document.addEventListener('keydown', fechar); window.addEventListener('resize', resize);
    return () => { document.removeEventListener('keydown', fechar); window.removeEventListener('resize', resize); };
  }, [aberto, teclado]);
  const sair = () => { cancelar(); setAberto(null); navegar?.(); };
  const fotos = (g: SecaoMenu) => <div className="menu-modelos-fotos" key={g.nome}>{g.modelos.length === 0 && <p className="menu-sem-modelos">Novos modelos em breve.</p>}{g.modelos.slice(0, 3).map(m => <Link prefetch={false} key={m.href} href={m.href} onClick={sair}><img src={m.imagem.startsWith('/vitrine/') ? m.imagem.replace('-1080.webp', '-640.webp') : m.imagem} srcSet={m.imagem.startsWith('/vitrine/') ? `${m.imagem.replace('-1080.webp', '-640.webp')} 640w, ${m.imagem} 1080w` : undefined} sizes="(max-width: 1080px) 40vw, 28vw" decoding="async" alt={m.nome} width={320} height={400} loading="lazy" /><span>{m.nome}</span></Link>)}</div>;
  const selecao = grupo?.subdivisoes?.find(s => s.nome === subdivisao) || grupo;
  if (movel) return <nav className="menu-modelos-movel" aria-label="Categorias e modelos">{grupos.map(g => <details key={g.nome}><summary>{g.nome}</summary><Link prefetch={false} className="menu-ver-categoria" href={g.href} onClick={sair}>Ver tudo em {g.nome}</Link>{fotos(g)}{g.subdivisoes?.map(s => <details key={s.nome} className="menu-subdivisao"><summary>{s.nome}</summary>{fotos(s)}<Link prefetch={false} className="menu-ver-categoria" href={s.href} onClick={sair}>Ver {s.nome.toLowerCase()}</Link></details>)}</details>)}</nav>;
  return <nav className="nav-d menu-modelos" aria-label="Categorias e modelos" onPointerLeave={e => { if (e.pointerType === 'mouse' && !teclado) agendar(null, 250); }} onBlur={e => {
    if (teclado && !e.currentTarget.contains(e.relatedTarget as Node | null)) setAberto(null);
  }}>
    <ul>{grupos.map(g => <li key={g.nome}>
      <button type="button" aria-expanded={aberto === g.nome} aria-controls={aberto === g.nome ? 'menu-modelos-painel' : undefined}
        onPointerEnter={e => { if (e.pointerType === 'mouse') agendar(g.nome, aberto ? 110 : 40); }}
        onClick={e => {
          cancelar();
          if (e.detail > 0) { setAberto(null); router.push(g.href); return; }
          gatilho.current = e.currentTarget;
          setTeclado(true);
          setAberto(g.nome);
        }}>{g.nome}</button>
    </li>)}</ul>
    {grupo && <div ref={painel} className="menu-modelos-painel" id="menu-modelos-painel" aria-label={`Modelos de ${grupo.nome}`} onPointerEnter={cancelar}>
      <div className="menu-modelos-lateral"><strong>{grupo.nome}</strong><Link prefetch={false} href={grupo.href} onClick={sair}>Ver todos os modelos</Link>{grupo.subdivisoes?.map(s => <Link prefetch={false} key={s.nome} href={s.href} data-ativa={subdivisao === s.nome || undefined} onMouseEnter={() => setSubdivisao(s.nome)} onFocus={() => setSubdivisao(s.nome)} onClick={sair}>{s.nome}</Link>)}<Link prefetch={false} href="/?todas=1" onClick={sair}>Coleção completa</Link></div>
      <div className="menu-modelos-conteudo">{selecao && fotos(selecao)}<button className="menu-modelos-fechar" type="button" onClick={() => { cancelar(); setAberto(null); gatilho.current?.focus(); }} aria-label="Fechar modelos">×</button></div>
    </div>}
  </nav>;
}
