'use client';
import { useSyncExternalStore } from 'react';

// Sacola guardada só no navegador (necessária para a compra funcionar; não é enviada a terceiros).
export type ItemSacola = { produtoId: number; slug: string; nome: string; tamanho: string; cor: string; qtd: number; preco: number; imagem: string };
const KEY = 'eder-sacola';
const ouvintes = new Set<() => void>();
let cache: ItemSacola[] | null = null;
const VAZIA: ItemSacola[] = [];

function ler(): ItemSacola[] {
  if (cache) return cache;
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); cache = Array.isArray(v) ? v.slice(0, 30) : []; } catch { cache = []; }
  return cache!;
}
function gravar(xs: ItemSacola[]) { cache = xs; try { localStorage.setItem(KEY, JSON.stringify(xs)); } catch {} ouvintes.forEach((f) => f()); }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { cache = null; ouvintes.forEach((f) => f()); } });

export function useSacola() {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, ler, () => VAZIA);
}
export const mesmo = (a: ItemSacola, b: Pick<ItemSacola, 'produtoId' | 'tamanho' | 'cor'>) => a.produtoId === b.produtoId && a.tamanho === b.tamanho && a.cor === b.cor;
export function adicionar(i: ItemSacola) {
  const xs = ler(); const j = xs.findIndex((x) => mesmo(x, i));
  gravar(j >= 0 ? xs.map((x, k) => (k === j ? { ...x, qtd: Math.min(10, x.qtd + i.qtd) } : x)) : [...xs, i]);
}
export function mudarQtd(i: ItemSacola, qtd: number) { gravar(qtd <= 0 ? ler().filter((x) => !mesmo(x, i)) : ler().map((x) => (mesmo(x, i) ? { ...x, qtd: Math.min(10, qtd) } : x))); }
export function esvaziar() { gravar([]); }
export const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
