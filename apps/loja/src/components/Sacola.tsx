'use client';
import Link from 'next/link';
import { useSacola } from '@/lib/sacola';

export function BotaoSacola() {
  const n = useSacola().reduce((s, i) => s + i.qtd, 0);
  return <Link className="bag" href="/sacola" aria-label={`Sacola, ${n} ${n === 1 ? 'item' : 'itens'}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 13H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>{n > 0 && <b aria-hidden="true">{n}</b>}</Link>;
}
