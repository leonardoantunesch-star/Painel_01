import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { brl, dataBR, nomeMes, hoje } from '@eder/db';
import { comissoesDoMes } from '@/lib/comissoes';
import { pagarComissao } from './actions';

export const metadata = { title: 'Comissões' };

export default async function Comissoes({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const u = await exigir('comissoes');
  const q = (await searchParams).mes; const atual = hoje().slice(0, 7);
  const mes = q && /^\d{4}-\d{2}$/.test(q) ? q : atual;
  const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(atual + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - i); return d.toISOString().slice(0, 7); });
  const ls = await comissoesDoMes(mes);
  const total = ls.reduce((s, x) => s + x.valor, 0);
  return (
    <>
      <div className="top"><div><h1>Comissões</h1><p>Calculadas pelas vendas de cada pessoa no mês. O percentual de cada um fica em Configurações.</p></div></div>
      <nav className="filtros" aria-label="Mês">{meses.map((m) => <Link key={m} className={`btn sm ${m === mes ? '' : 'line'}`} href={`/comissoes?mes=${m}`} aria-current={m === mes ? 'page' : undefined}>{nomeMes(m)}</Link>)}</nav>
      {mes === atual && <div className="alerta info" role="status">O mês ainda está em andamento: os valores mudam até o último dia.</div>}
      <div className="card tbl-wrap"><table><thead><tr><th>Pessoa</th><th className="num">Vendas</th><th className="num">Pedidos</th><th className="num">Percentual</th><th className="num">Comissão</th><th>Situação</th></tr></thead><tbody>
        {ls.length === 0 && <tr><td colSpan={6} className="muted">Nenhuma venda com vendedor neste mês. Defina o percentual de cada pessoa em Configurações e registre as vendas em Pedidos → Nova venda.</td></tr>}
        {ls.map((x) => <tr key={x.id}><td>{x.nome}</td><td className="num">{brl(x.vendas)}</td><td className="num">{x.pedidos}</td><td className="num">{x.pct.toLocaleString('pt-BR')}%</td><td className="num"><strong>{brl(x.valor)}</strong></td>
          <td>{x.pago ? <span className="tag ok">Paga em {dataBR(x.pago)}</span> : x.valor > 0 && mes < atual ? <form action={pagarComissao}><input type="hidden" name="usuarioId" value={x.id} /><input type="hidden" name="mes" value={mes} /><button className="btn sm" aria-label={`Registrar pagamento da comissão de ${x.nome}`}>Registrar pagamento</button></form> : <span className="muted">{x.valor > 0 ? 'Pagar depois do fim do mês' : '–'}</span>}</td></tr>)}
        {ls.length > 0 && <tr><td><strong>Total</strong></td><td className="num">{brl(ls.reduce((s, x) => s + x.vendas, 0))}</td><td /><td /><td className="num"><strong>{brl(total)}</strong></td><td /></tr>}
      </tbody></table></div>
      <p className="muted" style={{ marginTop: 10 }}>Ao registrar o pagamento, a comissão entra como saída no caixa (categoria Comissões).</p>
    </>
  );
}
