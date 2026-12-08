import Link from 'next/link';
import { brl, dataBR, nomeMes } from '@eder/db';

const W = 720, H = 240, PL = 64, PR = 14, PT = 14, PB = 30;
const kfmt = (c: number) => { const r = c / 100; return Math.abs(r) >= 1000 ? `${(r / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : r.toFixed(0); };

function escala(vals: number[]) {
  let lo = Math.min(0, ...vals), hi = Math.max(...vals, 1);
  const pad = (hi - lo) * 0.08; lo -= lo < 0 ? pad : 0; hi += pad;
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  return { y: (v: number) => PT + (H - PT - PB) * (1 - (v - lo) / (hi - lo)), ticks };
}

export function GraficoPrevisao({ pontos }: { pontos: { semana: string; base: number; otimista: number; pessimista: number }[] }) {
  const all = pontos.flatMap((p) => [p.base, p.otimista, p.pessimista]);
  const { y, ticks } = escala(all);
  const x = (i: number) => PL + ((W - PL - PR) * i) / Math.max(1, pontos.length - 1);
  const linha = (k: 'base' | 'otimista' | 'pessimista') => pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
  const area = `${pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.otimista).toFixed(1)}`).join('')}${[...pontos].reverse().map((p, j) => `L${x(pontos.length - 1 - j).toFixed(1)},${y(p.pessimista).toFixed(1)}`).join('')}Z`;
  const ult = pontos.at(-1)!;
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Previsão de caixa para ${pontos.length} semanas. No fim do período: pessimista ${brl(ult.pessimista)}, provável ${brl(ult.base)}, otimista ${brl(ult.otimista)}.`}>
        {ticks.map((t, i) => <g key={i}><line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="#E2E2E2" /><text x={PL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#666666">{kfmt(t)}</text></g>)}
        {Math.min(...all) < 0 && <line x1={PL} x2={W - PR} y1={y(0)} y2={y(0)} stroke="#B42318" strokeDasharray="4 4" />}
        <path d={area} fill="#111111" opacity=".08" />
        <path d={linha('otimista')} fill="none" stroke="#15703D" strokeWidth="2" strokeDasharray="6 4" />
        <path d={linha('pessimista')} fill="none" stroke="#B42318" strokeWidth="2" strokeDasharray="2 3" />
        <path d={linha('base')} fill="none" stroke="#111111" strokeWidth="2.5" />
        {pontos.map((p, i) => i % 2 === 0 && <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#666666">{dataBR(p.semana).slice(0, 5)}</text>)}
      </svg>
      <figcaption className="legend"><span><i style={{ background: '#111111' }} />Provável</span><span><i style={{ background: '#15703D' }} />Otimista</span><span><i style={{ background: '#B42318' }} />Pessimista</span></figcaption>
      <details className="ver" style={{ marginTop: 8 }}><summary>Ver os números</summary>
        <div className="tbl-wrap"><table><thead><tr><th>Semana de</th><th className="num">Pessimista</th><th className="num">Provável</th><th className="num">Otimista</th></tr></thead>
          <tbody>{pontos.map((p) => <tr key={p.semana}><td>{dataBR(p.semana)}</td><td className="num">{brl(p.pessimista)}</td><td className="num">{brl(p.base)}</td><td className="num">{brl(p.otimista)}</td></tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}

export function GraficoMeses({ dados }: { dados: { mes: string; entradas: number; saidas: number }[] }) {
  const max = Math.max(1, ...dados.flatMap((d) => [d.entradas, d.saidas]));
  const { y, ticks } = escala([0, max]);
  const bw = (W - PL - PR) / dados.length;
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Entradas e saídas dos últimos ${dados.length} meses. ${dados.map((d) => `${nomeMes(d.mes)}: entradas ${brl(d.entradas)}, saídas ${brl(d.saidas)}`).join('; ')}.`}>
        {ticks.map((t, i) => <g key={i}><line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="#E2E2E2" /><text x={PL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#666666">{kfmt(t)}</text></g>)}
        {dados.map((d, i) => { const x0 = PL + i * bw + bw * 0.18, w = bw * 0.3; return <g key={d.mes}>
          <rect x={x0} y={y(d.entradas)} width={w} height={y(0) - y(d.entradas)} rx="3" fill="#15703D" />
          <rect x={x0 + w + 4} y={y(d.saidas)} width={w} height={y(0) - y(d.saidas)} rx="3" fill="#B42318" opacity=".85" />
          <text x={x0 + w + 2} y={H - 10} textAnchor="middle" fontSize="11" fill="#666666">{nomeMes(d.mes)}</text></g>; })}
      </svg>
      <figcaption className="legend"><span><i style={{ background: '#15703D' }} />Entradas</span><span><i style={{ background: '#B42318' }} />Saídas</span></figcaption>
    </figure>
  );
}

export function Mini({ valores, rotulos, cor = '#111111', titulo }: { valores: number[]; rotulos: string[]; cor?: string; titulo: string }) {
  const max = Math.max(1, ...valores); const w = 22, g = 8, h = 46;
  return (
    <svg viewBox={`0 0 ${valores.length * (w + g)} ${h + 16}`} width={valores.length * (w + g)} height={h + 16} role="img" aria-label={`${titulo}: ${rotulos.map((r, i) => `${r} ${valores[i]}`).join(', ')}`}>
      {valores.map((v, i) => <g key={i}><rect x={i * (w + g)} y={h - (h * v) / max} width={w} height={Math.max(1, (h * v) / max)} rx="3" fill={cor} opacity={i === valores.length - 1 ? 1 : 0.45} /><text x={i * (w + g) + w / 2} y={h + 13} fontSize="10" textAnchor="middle" fill="#666666">{rotulos[i]}</text></g>)}
    </svg>
  );
}

// Vendas por semana (8 semanas): barras pretas, a semana atual cheia e as anteriores em cinza.
export function GraficoSemanas({ dados }: { dados: { semana: string; total: number; n: number }[] }) {
  const Wd = 640, Hd = 220, pl = 52, pr = 8, pt = 18, pb = 30;
  const max = Math.max(1, ...dados.map((d) => d.total));
  // Escala com passos redondos (1, 2 ou 5 vezes uma potência de 10, em reais).
  const { y, ticks } = (() => { const bruto = max / 100 / 4, pot = 10 ** Math.floor(Math.log10(Math.max(bruto, 1))), passo = [1, 2, 5, 10].map((k) => k * pot).find((k) => k >= bruto)! * 100; const hi = Math.max(passo, Math.ceil((max * 1.08) / passo) * passo); return { y: (v: number) => pt + (Hd - pt - pb) * (1 - v / hi), ticks: Array.from({ length: Math.round(hi / passo) + 1 }, (_, i) => i * passo) }; })();
  const bw = (Wd - pl - pr) / dados.length;
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${Wd} ${Hd}`} width="100%" role="img" aria-label={`Vendas por semana. ${dados.map((d) => `Semana de ${dataBR(d.semana).slice(0, 5)}: ${brl(d.total)}`).join('; ')}.`}>
        {ticks.map((t, i) => <g key={i}><line x1={pl} x2={Wd - pr} y1={y(t)} y2={y(t)} stroke="#E6E6E6" /><text x={pl - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#666666">{kfmt(t)}</text></g>)}
        {dados.map((d, i) => { const w = Math.min(44, bw * 0.56), x0 = pl + i * bw + (bw - w) / 2, atual = i === dados.length - 1; return <g key={d.semana}>
          <rect x={x0} y={y(d.total)} width={w} height={Math.max(d.total ? 2 : 0, y(0) - y(d.total))} fill={atual ? '#111111' : '#BDBDBD'} />
          {atual && d.total > 0 && <text x={x0 + w / 2} y={y(d.total) - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="#111111">{kfmt(d.total)}</text>}
          <text x={x0 + w / 2} y={Hd - 10} textAnchor="middle" fontSize="11" fill="#666666">{dataBR(d.semana).slice(0, 5)}</text></g>; })}
      </svg>
      <details className="ver" style={{ marginTop: 6 }}><summary>Ver os números</summary>
        <div className="tbl-wrap"><table><thead><tr><th>Semana de</th><th className="num">Pedidos</th><th className="num">Vendas</th></tr></thead>
          <tbody>{dados.map((d) => <tr key={d.semana}><td>{dataBR(d.semana)}</td><td className="num">{d.n}</td><td className="num">{brl(d.total)}</td></tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}

// Barras horizontais com rótulo e valor (andamento dos pedidos, canais de venda).
export function Barras({ itens, formato = 'n' }: { itens: { rotulo: string; valor: number; tom?: string; href?: string }[]; formato?: 'n' | 'brl' }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <ul className="barras">{itens.map((i) => (
      <li key={i.rotulo}>
        <span className="barras-r">{i.href ? <Link href={i.href}>{i.rotulo}</Link> : i.rotulo}</span>
        <span className="barras-v">{formato === 'brl' ? brl(i.valor) : i.valor}</span>
        <span className="barras-t" aria-hidden="true"><span className={i.tom ?? ''} style={{ width: `${Math.max(i.valor ? 3 : 0, (i.valor / max) * 100)}%` }} /></span>
      </li>))}
    </ul>
  );
}
