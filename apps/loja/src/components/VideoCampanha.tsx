'use client';
import { useEffect, useRef, useState } from 'react';
export function VideoCampanha() {
  const ref = useRef<HTMLVideoElement>(null);
  const [ativo, setAtivo] = useState(false);
  const [carregar, setCarregar] = useState(false);
  const pausado = useRef(false);
  const manual = useRef(false);
  const visivel = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const observar = new IntersectionObserver(([e]) => {
      visivel.current = e.isIntersecting;
      if (e.isIntersecting && !media.matches && !pausado.current) { setCarregar(true); el.play().catch(() => {}); }
      else el.pause();
    }, { threshold: .25 });
    observar.observe(el);
    return () => observar.disconnect();
  }, []);
  return <div className="campanha-video">
    <video ref={ref} src={carregar ? '/campanha/eder-sem-audio.mp4' : undefined} poster="/campanha/eder-poster.webp" width={576} height={1024} muted playsInline loop preload="none" aria-label="Modelo usando camiseta preta da Eder Modas; vídeo sem áudio" onCanPlay={() => { if (visivel.current && !pausado.current && (manual.current || !matchMedia('(prefers-reduced-motion: reduce)').matches)) ref.current?.play().catch(() => {}); }} onPlay={() => setAtivo(true)} onPause={() => setAtivo(false)} />
    <button type="button" className="video-controle" onClick={() => {
      if (ativo) { pausado.current = true; ref.current?.pause(); }
      else { manual.current = true; pausado.current = false; setCarregar(true); ref.current?.play().catch(() => {}); }
    }}>{ativo ? 'Pausar vídeo' : 'Reproduzir vídeo'}</button>
  </div>;
}
