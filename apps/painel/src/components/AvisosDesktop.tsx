'use client';
import { useEffect } from 'react';

type Desktop = { notificar(titulo: string, texto: string): void };

// Só faz algo dentro do programa de desktop do Windows. No navegador, não aparece nada.
// A cada minuto pergunta ao painel se há novidade (mensagem nova, Pix pago, conta vencendo) e mostra o aviso do Windows.
export function AvisosDesktop() {
  useEffect(() => {
    const d = (window as unknown as { ederDesktop?: Desktop }).ederDesktop; if (!d?.notificar) return;
    let desde = Date.now(), parar = false;
    const ciclo = async () => {
      if (parar) return;
      try { const r = await fetch(`/api/notificacoes?desde=${desde}`, { cache: 'no-store' }); if (r.ok) { const j = await r.json(); desde = j.agora; for (const a of j.avisos) d.notificar(a.titulo, a.texto); } } catch {}
    };
    const id = setInterval(ciclo, 60e3);
    return () => { parar = true; clearInterval(id); };
  }, []);
  return null;
}
