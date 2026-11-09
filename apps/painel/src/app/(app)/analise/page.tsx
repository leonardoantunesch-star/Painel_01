import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { brl, dataBR } from '@eder/db';
import { abc } from '@/lib/gestao';

export const metadata = { title: 'Curva ABC' };
const PERIODOS = [30, 90, 180];

export default async function Analise({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  await exigir('analise');
  const q = Number((await searchParams).dias); const dias = PERIODOS.includes(q) ? q : 90;
  const ls = await abc(dias);
  const classes = (['A', 'B', 'C'] as const).map((c) => { const x = ls.filter((l) => l.classe === c); return { c, n: x.length, receita: x.reduce((s, l) => s + l.receita, 0) }; });
  const parados = ls.filter((l) => l.parado);
  const semCusto = ls.filter((l) => l.margem == null).length;
  const acabando = ls.filter((l) => l.classe === 'A' && l.coberturaDias != null && l.coberturaDias < 21);
  return (
    <>
      <div className="top"><div><h1>Curva ABC e estoque</h1><p>Quais peças trazem o faturamento, quais estão paradas e quanto tempo o estoque dura no ritmo atual.</p></div></div>
      <nav className="filtros" aria-label="Período">{PERIODOS.map((d) => <Link key={d} className={`btn sm ${d === dias ? '' : 'line'}`} href={`/analise?dias=${d}`} aria-current={d === dias ? 'page' : undefined}>Últimos {d} dias</Link>)}</nav>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        {classes.map((k) => <div key={k.c} className="card kpi"><div className="k">Classe {k.c} · {k.n} {k.n === 1 ? 'produto' : 'produtos'}</div><div className="v">{brl(k.receita)}</div><div className="s">{k.c === 'A' ? 'Fazem cerca de 80% das vendas: nunca deixe faltar.' : k.c === 'B' ? 'Os próximos 15%: repor com atenção.' : 'O resto: compre pouco ou faça promoção.'}</div></div>)}
      </div>
      {acabando.length > 0 && <div className="alerta warn" role="status"><strong>Classe A acabando:</strong>&nbsp;{acabando.map((l) => `${l.nome} (${l.coberturaDias} dias)`).join(', ')}. Vale repor antes de faltar.</div>}
      {parados.length > 0 && <section className="card" style={{ marginBottom: 16 }}><h2>Produtos parados</h2><p className="muted">Têm estoque e não vendem há 60 dias ou mais. Bons candidatos a promoção, vitrine ou kit.</p>
        <ul className="list">{parados.map((l) => <li key={l.id}><strong>{l.nome}</strong> <span className="muted">· {l.estoque} {l.estoque === 1 ? 'peça' : 'peças'} · {l.ultima ? `última venda em ${dataBR(l.ultima)}` : 'nunca vendeu'}</span></li>)}</ul></section>}
      <div className="card tbl-wrap"><table><thead><tr><th>Produto</th><th>Classe</th><th className="num">Vendido</th><th className="num">Peças</th><th className="num">% do total</th><th className="num">Acumulado</th><th className="num">Estoque</th><th className="num">Dura</th><th className="num">Margem</th></tr></thead><tbody>
        {ls.map((l) => <tr key={l.id}><td>{l.nome}<br /><small className="muted">{l.categoria}</small></td><td><span className={`tag ${l.classe === 'A' ? 'ok' : l.classe === 'B' ? 'warn' : 'n'}`}>{l.classe}</span></td>
          <td className="num">{brl(l.receita)}</td><td className="num">{l.qtd}</td><td className="num">{l.pct.toLocaleString('pt-BR')}%</td><td className="num">{l.acumulado.toLocaleString('pt-BR')}%</td>
          <td className="num">{l.estoque}</td><td className="num">{l.coberturaDias == null ? '–' : `${l.coberturaDias} dias`}</td><td className="num">{l.margem == null ? '–' : `${l.margem.toLocaleString('pt-BR')}%`}</td></tr>)}
      </tbody></table></div>
      {semCusto > 0 && <p className="muted" style={{ marginTop: 10 }}>A margem aparece depois que o custo da peça é conhecido: registre as compras em Compras e fornecedores ({semCusto} {semCusto === 1 ? 'produto ainda sem custo' : 'produtos ainda sem custo'}).</p>}
    </>
  );
}
