'use client';
import { useEffect, useRef, type ReactNode } from 'react';
export function MovimentoInstitucional({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!root || !('IntersectionObserver' in window)) return;
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        if (media.matches) continue;
        const animation = entry.target.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.3,1)' });
        animations.add(animation);
        animation.onfinish = () => animations.delete(animation);
      }
    }, { threshold: .12 });
    root.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
    const stop = () => { if (media.matches) { animations.forEach(a => a.cancel()); animations.clear(); } };
    media.addEventListener('change', stop);
    return () => { observer.disconnect(); animations.forEach(a => a.cancel()); media.removeEventListener('change', stop); };
  }, []);
  return <div className="institucional" ref={ref}>{children}</div>;
}
