import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { brl, nomeMes, hoje, progressoMeta } from '@eder/db';
import { metasDoMes } from '@/lib/gestao';
import { definirMeta } from './actions';

export const metadata = { title: 'Metas' };

function Barra({ meta, vendido, mes, rotulo }: { meta: number; vendido: number; mes: string; rotulo: string }) {
  if (!meta) return <span className="muted">Sem meta</span>;
  const p = progressoMeta(meta, vendido, mes, hoje());
  return (
    <div>
      <div className="meta-bar" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(p.pct))} aria-valuetext={`${p.pct.toLocaleString('pt-BR')}% da meta`}><span style={{ width: `${Math.min(100, p.pct)}%` }} className={p.noRitmo ? 'ok' : 'warn'} /></div>
      <small className="muted">{p.pct.toLocaleString('pt-BR')}% · {p.falta ? `faltam ${brl(p.falta)}${p.restam ? ` (${brl(p.porDia)} por dia)` : ''}` : 'meta batida'}{p.restam > 0 && p.falta > 0 ? (p.noRitmo ? ' · no ritmo' : ' · abaixo do ritmo') : ''}</small>
    </div>
  );
}

function CampoMeta({ mes, usuarioId, valor, nome }: { mes: string; usuarioId: number; valor: number; nome: string }) {
  return (
    <form action={definirMeta} className="row" style={{ gap: 6, alignItems: 'end', flexWrap: 'nowrap' }}>
      <input type="hidden" name="mes" value={mes} /><input type="hidden" name="usuarioId" value={usuarioId} />
      <div className="field" style={{ minWidth: 0 }}><label htmlFor={`m-${usuarioId}`} className="sr">Meta de {nome} em reais</label><input id={`m-${usuarioId}`} name="valor" inputMode="decimal" placeholder="0,00" defaultValue={valor ? (valor / 100).toFixed(2).replace('.', ',') : ''} style={{ width: 120 }} /></div>
      <button className="btn sm line" aria-label={`Salvar meta de ${nome}`}>Salvar</button>
    </form>
  );
}

export default async function Metas({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const u = await exigir('metas'); const dono = u.papel === 'dono';
  const q = (await searchParams).mes; const atual = hoje().slice(0, 7);
  const mes = q && /^\d{4}-\d{2}$/.test(q) ? q : atual;
  const meses = [1, 0, -1, -2, -3].map((i) => { const d = new Date(atual + '-15T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + i); return d.toISOString().slice(0, 7); });
  const { loja, pessoas } = await metasDoMes(mes);
  return (
    <>
      <div className="top"><div><h1>Metas de venda</h1><p>Meta do mês para a loja e para cada vendedor, com o quanto falta por dia. Conta todos os pedidos não cancelados do mês.</p></div></div>
      <nav className="filtros" aria-label="Mês">{meses.map((m) => <Link key={m} className={`btn sm ${m === mes ? '' : 'line'}`} href={`/metas?mes=${m}`} aria-current={m === mes ? 'page' : undefined}>{nomeMes(m)}</Link>)}</nav>
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Loja inteira</h2>
        <p style={{ fontSize: 22, margin: '4px 0 8px' }}><strong>{brl(loja.vendido)}</strong>{loja.meta ? <span className="muted"> de {brl(loja.meta)}</span> : null}</p>
        <Barra meta={loja.meta} vendido={loja.vendido} mes={mes} rotulo="Meta da loja" />
        {loja.semVendedor > 0 && <p className="muted" style={{ marginTop: 6 }}>{brl(loja.semVendedor)} vieram de vendas sem vendedor (loja online, maquininha e marketplaces).</p>}
        {dono && <div style={{ marginTop: 10 }}><CampoMeta mes={mes} usuarioId={0} valor={loja.meta} nome="a loja" /></div>}
      </section>
      <div className="card tbl-wrap"><table><thead><tr><th>Vendedor</th><th className="num">Vendido</th><th className="num">Meta</th><th style={{ minWidth: 220 }}>Progresso</th>{dono && <th>Definir meta</th>}</tr></thead><tbody>
        {pessoas.map((p) => <tr key={p.id}><td>{p.nome}</td><td className="num">{brl(p.vendido)}</td><td className="num">{p.meta ? brl(p.meta) : '–'}</td><td><Barra meta={p.meta} vendido={p.vendido} mes={mes} rotulo={`Meta de ${p.nome}`} /></td>{dono && <td><CampoMeta mes={mes} usuarioId={p.id} valor={p.meta} nome={p.nome} /></td>}</tr>)}
      </tbody></table></div>
      {!dono && <p className="muted" style={{ marginTop: 10 }}>Só o dono define as metas.</p>}
    </>
  );
}
