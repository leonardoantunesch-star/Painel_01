'use client';
import { useEffect, useState } from 'react';
export function AvisosTopo() {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | undefined;
    const ajustar = () => {
      if (timer) clearInterval(timer);
      if (!pausado && !media.matches) timer = setInterval(() => setAtual(n => (n + 1) % 3), 5000);
    };
    ajustar(); media.addEventListener('change', ajustar);
    return () => { if (timer) clearInterval(timer); media.removeEventListener('change', ajustar); };
  }, [pausado]);
  return <div className="faixa-topo" onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)} onFocus={() => setPausado(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPausado(false); }}>
    <div className="avisos-ciclo" role="group" aria-label="Avisos da loja">
      <div className="aviso-slide" hidden={atual !== 0}>5% OFF em compras no PIX</div>
      <div className="aviso-slide" hidden={atual !== 1}>Revendedor oficial <a href="https://www.heelclothing.com.br/" target="_blank" rel="noopener noreferrer">Heel Clothing</a></div>
      <div className="aviso-slide" hidden={atual !== 2}>Frete grátis acima de R$ 350</div>
    </div>
  </div>;
}
