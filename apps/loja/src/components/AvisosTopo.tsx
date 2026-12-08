'use client';
import { useEffect, useState } from 'react';
import type { Aviso } from '@eder/db';

// Faixa preta do topo. Os avisos vêm do painel (Loja online); trocam a cada 5 s, param com o mouse em cima
// ou com "menos movimento" ligado no aparelho.
export function AvisosTopo({ avisos }: { avisos: Aviso[] }) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const n = avisos.length;
  useEffect(() => {
    if (n < 2) return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | undefined;
    const ajustar = () => {
      if (timer) clearInterval(timer);
      if (!pausado && !media.matches) timer = setInterval(() => setAtual(i => (i + 1) % n), 5000);
    };
    ajustar(); media.addEventListener('change', ajustar);
    return () => { if (timer) clearInterval(timer); media.removeEventListener('change', ajustar); };
  }, [pausado, n]);
  if (!n) return null;
  return <div className="faixa-topo" onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)} onFocus={() => setPausado(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPausado(false); }}>
    <div className="avisos-ciclo" role="group" aria-label="Avisos da loja">
      {avisos.map((a, i) => <div key={i} className="aviso-slide" hidden={atual % n !== i}>
        {a.link ? <a href={a.link} {...(a.link.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{a.texto}</a> : a.texto}
      </div>)}
    </div>
  </div>;
}
