'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icone } from '@/components/icons';

type Item = { href: string; nome: string; ic: string; grupo: string };

// Menu lateral claro, com os itens em grupos. No celular vira uma barra no topo com o botão "Menu".
export function Lateral({ itens, marca, nome, papel, children }: { itens: Item[]; marca: React.ReactNode; nome: string; papel: string; children: React.ReactNode }) {
  const p = usePathname();
  const [aberto, setAberto] = useState(false);
  // Item clicado fica preto na hora, antes de a página nova chegar do servidor.
  const [indo, setIndo] = useState<string | null>(null);
  useEffect(() => { setAberto(false); setIndo(null); }, [p]);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    addEventListener('keydown', esc); document.body.classList.add('travado');
    return () => { removeEventListener('keydown', esc); document.body.classList.remove('travado'); };
  }, [aberto]);
  // Tabelas que rolam para o lado ficam alcançáveis pelo teclado (e só elas, para não criar paradas à toa).
  useEffect(() => {
    const marcar = () => document.querySelectorAll<HTMLElement>('.tbl-wrap').forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 1) {
        el.tabIndex = 0; el.setAttribute('role', 'region');
        if (!el.getAttribute('aria-label')) { const h = el.closest('section, .card')?.querySelector('h2, h3')?.textContent?.trim(); el.setAttribute('aria-label', `${h ? 'Tabela: ' + h : 'Tabela'} (role para o lado)`); el.dataset.rotulo = '1'; }
      } else if (el.dataset.rotulo) { el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label'); delete el.dataset.rotulo; }
    });
    marcar(); const t = setTimeout(marcar, 600); addEventListener('resize', marcar);
    const mo = new MutationObserver(() => marcar()); mo.observe(document.querySelector('main') ?? document.body, { childList: true, subtree: true });
    return () => { clearTimeout(t); removeEventListener('resize', marcar); mo.disconnect(); };
  }, [p]);

  const grupos = [...new Set(itens.map((i) => i.grupo))];
  const iniciais = nome.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'E';
  return (
    <aside className={`side${aberto ? ' aberto' : ''}`}>
      <div className="side-top">
        <Link className="brand" href="/" aria-label="Eder Modas, início do painel">{marca}</Link>
        <button type="button" className="menu-bt" aria-expanded={aberto} aria-controls="gaveta" onClick={() => setAberto(!aberto)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{aberto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          {aberto ? 'Fechar' : 'Menu'}
        </button>
      </div>
      <div id="gaveta" className="gaveta">
        <nav className="nav" aria-label="Painel">{grupos.map((g, k) => (
          <div className="grupo" key={g}>
            <p className="grupo-t" id={`g-${k}`}>{g}</p>
            <ul aria-labelledby={`g-${k}`}>{itens.filter((i) => i.grupo === g).map((i) => {
              // Fica marcado o item de endereço mais específico (Estoque fica dentro de Vendas, por exemplo).
              const casa = (h: string) => h === '/' ? p === '/' : p === h || p.startsWith(h + '/');
              const aqui = casa(i.href) && !itens.some((o) => o.href.length > i.href.length && casa(o.href));
              const on = indo ? indo === i.href : aqui;
              return <li key={i.href}><Link href={i.href} aria-current={aqui ? 'page' : undefined} data-on={on ? '' : undefined} data-indo={indo === i.href ? '' : undefined}
                onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !aqui) setIndo(i.href); }}><Icone n={i.ic} />{i.nome}</Link></li>;
            })}</ul>
          </div>))}
        </nav>
        <div className="side-foot">
          <span className="ava" aria-hidden="true">{iniciais}</span>
          <span className="quem"><b>{nome}</b><small>{papel}</small></span>
          {children}
        </div>
      </div>
    </aside>
  );
}
