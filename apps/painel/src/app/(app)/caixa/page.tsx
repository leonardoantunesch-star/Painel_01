import { exigir } from '@/lib/auth';
import { base, porMes, nomesClientes } from '@/lib/dados';
import { brl, dataBR, hoje, addDias } from '@eder/db';
import { GraficoPrevisao, GraficoMeses } from '@/components/graficos';
import { FormLancamento, FormConta } from './forms';
import { baixar } from './actions';

export const metadata = { title: 'Caixa e previsão' };

export default async function Caixa() {
  await exigir('caixa');
  const { ls, cs, previsao } = await base(); const nomes = await nomesClientes(); const H = hoje();
  const meses = porMes(ls, 6); const m = meses.at(-1)!;
  const abertas = cs.filter((c) => !c.pagoEm && c.vencimento <= addDias(H, 30)).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  const ult = [...ls].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id).slice(0, 12);
  const fim = previsao.pontos.at(-1)!;
  return (
    <>
      <div className="top"><div><h1>Caixa e previsão</h1><p>Todo o dinheiro da empresa em uma tela: o que entrou, o que saiu e o que vem pela frente.</p></div></div>
      {previsao.alerta ? <div className="alerta bad" role="status"><strong>Vai faltar dinheiro?</strong>&nbsp;No cenário {previsao.alerta.cenario}, o saldo fica em {brl(previsao.alerta.saldo)} na semana de {dataBR(previsao.alerta.semana)}.</div>
        : <div className="alerta ok" role="status">Nos três cenários, o caixa fica positivo pelos próximos 90 dias.</div>}
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card kpi"><div className="k">Saldo atual</div><div className="v">{brl(previsao.saldoAtual)}</div></div>
        <div className="card kpi"><div className="k">Entradas no mês</div><div className="v up">{brl(m.entradas)}</div></div>
        <div className="card kpi"><div className="k">Saídas no mês</div><div className="v down">{brl(m.saidas)}</div></div>
        <div className="card kpi"><div className="k">Resultado do mês</div><div className={`v ${m.entradas - m.saidas >= 0 ? 'up' : 'down'}`}>{brl(m.entradas - m.saidas)}</div></div>
      </div>
      <section className="card" style={{ marginBottom: 16 }} aria-labelledby="h-prev">
        <div className="card-h"><h2 id="h-prev">Previsão de caixa: próximos 90 dias</h2><span className="muted">Em 90 dias: pessimista {brl(fim.pessimista)} · provável {brl(fim.base)} · otimista {brl(fim.otimista)}</span></div>
        <GraficoPrevisao pontos={previsao.pontos} />
        <details className="ver" style={{ marginTop: 6 }}><summary>Como a previsão é calculada</summary><ul className="muted">{previsao.premissas.map((p) => <li key={p}>{p}</li>)}</ul></details>
      </section>
      <div className="grid g21" style={{ marginBottom: 16 }}>
        <section className="card" aria-labelledby="h-meses"><h2 id="h-meses">Entradas e saídas por mês</h2><GraficoMeses dados={meses} /></section>
        <section className="card" aria-labelledby="h-form"><h2 id="h-form" style={{ marginBottom: 12 }}>Registrar</h2><FormLancamento /></section>
      </div>
      <div className="grid g21" style={{ marginBottom: 16 }}>
        <section className="card" aria-labelledby="h-abertas"><h2 id="h-abertas">Contas a pagar e a receber (até 30 dias)</h2>
          <div className="tbl-wrap"><table><thead><tr><th>Vencimento</th><th>Conta</th><th>Tipo</th><th className="num">Valor</th><th><span className="sr">Ação</span></th></tr></thead><tbody>
            {abertas.slice(0, 40).map((c) => <tr key={c.id}><td>{dataBR(c.vencimento)} {c.vencimento < H && <span className="tag bad">vencida</span>}</td><td>{c.descricao}{c.clienteId && <><br /><span className="muted">{nomes.get(c.clienteId)?.nome}</span></>}</td><td><span className={`tag ${c.tipo === 'pagar' ? 'n' : 'ac'}`}>{c.tipo === 'pagar' ? 'A pagar' : 'A receber'}</span></td><td className="num">{brl(c.valor)}</td>
              <td><form action={baixar}><input type="hidden" name="id" value={c.id} /><button className="btn line sm" aria-label={`Dar baixa: ${c.descricao}`}>Dar baixa</button></form></td></tr>)}
          </tbody></table></div>
        </section>
        <section className="card" aria-labelledby="h-nc"><h2 id="h-nc" className="sr">Nova conta</h2><FormConta clientes={[...nomes.values()].map((c) => ({ id: c.id, nome: c.nome }))} /></section>
      </div>
      <section className="card" aria-labelledby="h-ult"><h2 id="h-ult">Últimos lançamentos</h2>
        <div className="tbl-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th className="num">Valor</th></tr></thead><tbody>
          {ult.map((l) => <tr key={l.id}><td>{dataBR(l.data)}</td><td>{l.descricao}</td><td>{l.categoria}</td><td className={`num ${l.tipo === 'entrada' ? 'up' : 'down'}`}>{l.tipo === 'entrada' ? '+' : '−'} {brl(l.valor)}</td></tr>)}
        </tbody></table></div>
      </section>
    </>
  );
}
