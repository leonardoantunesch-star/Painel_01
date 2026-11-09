// Dinheiro em centavos e datas em texto AAAA-MM-DD (fuso de Brasília).
export const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const reais = (v: string) => Math.round(parseFloat(v.replace(/\./g, '').replace(',', '.')) * 100);

export function hoje(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
export function addDias(d: string, n: number): string {
  const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10);
}
export function difDias(a: string, b: string): number {
  return Math.round((new Date(a + 'T12:00:00Z').getTime() - new Date(b + 'T12:00:00Z').getTime()) / 864e5);
}
export const dataBR = (d: string) => d.split('-').reverse().join('/');
export const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export function quantil(xs: number[], q: number) {
  if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mesDe = (d: string) => d.slice(0, 7);
export const nomeMes = (ym: string) => new Date(ym + '-15T12:00:00Z').toLocaleDateString('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' }).replace('.', '');
export const mesExtenso = (ym: string) => new Date(ym + '-15T12:00:00Z').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
// Ordem natural dos tamanhos: PP, P, M, G, GG, XG... depois os números (36, 38, 40...) e por fim o resto (U).
const ORDEM_LETRAS = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'EG', 'EGG'];
export function ordenarTamanhos(ts: string[]) {
  const peso = (t: string) => { const i = ORDEM_LETRAS.indexOf(t); if (i >= 0) return i; const n = Number(t); return Number.isFinite(n) ? 100 + n : 1000; };
  return [...ts].sort((a, b) => peso(a) - peso(b) || a.localeCompare(b));
}
export const entradasEstoque = (e: Record<string, number>) => ordenarTamanhos(Object.keys(e)).map((t) => [t, e[t]] as [string, number]);
