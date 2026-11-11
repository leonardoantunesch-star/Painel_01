'use client';
import { useEffect } from 'react';
export function EntradaPainel() {
  useEffect(() => {
    fetch('/api/sessao/confirmar', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    const restaurar = (e: PageTransitionEvent) => { if (e.persisted) window.location.replace('/login'); };
    window.addEventListener('pageshow', restaurar);
    return () => window.removeEventListener('pageshow', restaurar);
  }, []);
  return null;
}
