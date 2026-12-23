'use client';
import Lenis from 'lenis';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

// Rolagem suave com a roda do mouse e o touchpad (Lenis). No celular o toque continua sendo o do próprio aparelho.
// Fica desligada para quem ativou "reduzir movimento" e pausa enquanto o menu do celular ou uma janela está aberta.
const zerar = (l: Lenis | null) => { if (l && !l.isStopped) { l.stop(); l.start(); } };

export function RolagemSuave() {
  const lenis = useRef<Lenis | null>(null);
  const path = usePathname();
  const qs = useSearchParams().toString();

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const travada = () => document.body.classList.contains('travado') || !!document.querySelector('dialog[open]');
    const ajustar = () => { if (travada()) lenis.current?.stop(); else lenis.current?.start(); };
    const ligar = () => {
      lenis.current?.destroy(); lenis.current = null;
      if (media.matches) return;
      // allowNestedScroll: áreas com rolagem própria (painel do menu, tabelas) continuam rolando sozinhas.
      lenis.current = new Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 1, anchors: true, allowNestedScroll: true });
      ajustar();
    };
    ligar();
    // Qualquer clique interrompe o deslize que sobrou: assim, um link para outra página ou categoria abre no topo dela.
    // (depois disso, os links "#..." da mesma página ainda ganham a rolagem suave do Lenis)
    const clique = () => zerar(lenis.current);
    document.addEventListener('click', clique, true);
    media.addEventListener('change', ligar);
    const observador = new MutationObserver(ajustar);
    observador.observe(document.body, { attributes: true, attributeFilter: ['class', 'open'], subtree: true });
    return () => { document.removeEventListener('click', clique, true); observador.disconnect(); media.removeEventListener('change', ligar); lenis.current?.destroy(); lenis.current = null; };
  }, []);

  // Trocas de página sem clique (teclado, voltar): a mesma limpeza.
  useEffect(() => zerar(lenis.current), [path, qs]);

  return null;
}
