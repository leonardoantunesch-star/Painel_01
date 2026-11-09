'use client';
import { useRef } from 'react';

// Fileira de produtos que rola para o lado (com o dedo, o mouse ou o teclado) e setas para avançar.
export function Carrossel({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const mover = (dir: number) => { const el = ref.current; if (!el) return; el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return (
    <div className="carrossel">
      <div className="setas">
        <button type="button" onClick={() => mover(-1)} aria-label={`Voltar em ${titulo}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button>
        <button type="button" onClick={() => mover(1)} aria-label={`Avançar em ${titulo}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button>
      </div>
      <ul ref={ref} className="trilho" tabIndex={0} aria-label={`${titulo} (role para o lado)`}>{children}</ul>
    </div>
  );
}
