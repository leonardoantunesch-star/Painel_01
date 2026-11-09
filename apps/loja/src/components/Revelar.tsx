'use client';
import { useEffect } from 'react';

// Fotos e blocos marcados com data-revela aparecem com um leve movimento quando entram na tela.
// Quem prefere menos movimento no sistema vê tudo parado (o CSS cuida disso).
export function Revelar() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-revela]')];
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('visivel')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}
