'use client';
import { useEffect, useRef, useState } from 'react';

// Fileira de produtos que rola para o lado (com o dedo, o mouse ou o teclado) e setas para avançar.
export function Carrossel({ titulo, children, variante = 'produtos' }: { titulo: string; children: React.ReactNode; variante?: 'produtos' | 'estilos' | 'galeria' }) {
  const ref = useRef<HTMLUListElement>(null);
  const animacao = useRef<number | null>(null);
  useEffect(() => () => { if (animacao.current !== null) cancelAnimationFrame(animacao.current); }, []);
  const [limites, setLimites] = useState({ inicio: true, fim: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const atualizar = () => setLimites({ inicio: el.scrollLeft < 2, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    atualizar();
    const observer = new ResizeObserver(atualizar);
    observer.observe(el);
    el.addEventListener('scroll', atualizar, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener('scroll', atualizar); };
  }, [children]);
  const mover = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    if (animacao.current !== null) cancelAnimationFrame(animacao.current);
    const inicio = el.scrollLeft;
    const destino = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, inicio + dir * el.clientWidth * .8));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.scrollLeft = destino; return; }
    const tempo = performance.now();
    const quadro = (agora: number) => {
      const t = Math.min(1, (agora - tempo) / 1100);
      const suave = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2;
      el.scrollLeft = inicio + (destino - inicio) * suave;
      animacao.current = t < 1 ? requestAnimationFrame(quadro) : null;
    };
    animacao.current = requestAnimationFrame(quadro);
  };
  const interromper = () => { if (animacao.current !== null) cancelAnimationFrame(animacao.current); animacao.current = null; };
  return (
    <div className={`carrossel carrossel-${variante}`}>
      {variante !== 'produtos' && <div className="setas">
        <button type="button" disabled={limites.inicio} onClick={() => mover(-1)} aria-label={`Voltar em ${titulo}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button>
        <button type="button" disabled={limites.fim} onClick={() => mover(1)} aria-label={`Avançar em ${titulo}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button>
      </div>}
      <ul onTouchStart={interromper} onWheel={interromper} onPointerDown={interromper} ref={ref} className="trilho" tabIndex={0} aria-label={`${titulo} (role para o lado)`}>{children}</ul>
    </div>
  );
}
