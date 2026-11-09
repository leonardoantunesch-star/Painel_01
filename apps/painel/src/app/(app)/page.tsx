import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { base, fila, vendas, nomesClientes } from '@/lib/dados';
import { brl, dataBR, hoje, addDias } from '@eder/db';

export const metadata = { title: 'Visão geral' };

export default async function Inicio({ searchParams }: { searchParams: Promise<{ 'sem-acesso'?: string }> }) {
  const u = await exigir('inicio');
  const sp = await searchParams;
  const fin = u.papel !== 'atendimento', at = u.papel !== 'financeiro';
  const H = hoje();
  const [vh, v7, v7a, b, f, nomes] = await Promise.all([vendas(0), vendas(6), vendas(13, 6), fin ? base() : null, at ? fila(5) : null, nomesClientes()]);
  const varSem = v7a.total ? ((v7.total - v7a.total) / v7a.total) * 100 : 0;
  const vencido = b ? b.receber.filter((c) => !c.pagoEm && c.vencimento < H) : [];
  const pagar7 = b ? b.cs.filter((c) => c.tipo === 'pagar' && !c.pagoEm && c.vencimento >= H && c.vencimento < addDias(H, 7)) : [];
  return (
    <>
      <div className="top"><div><h1>Visão geral</h1><p>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })}</p></div></div>
      {sp['sem-acesso'] && <div className="alerta warn" role="status">Seu perfil não tem acesso a essa área.</div>}
      {b?.previsao.alerta && <div className="alerta bad" role="status"><strong>Atenção ao caixa:</strong>&nbsp;no cenário {b.previsao.alerta.cenario}, o saldo fica negativo na semana de {dataBR(b.previsao.alerta.semana)} ({brl(b.previsao.alerta.saldo)}). <Link href="/caixa">Ver previsão</Link></div>}
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card kpi"><div className="k">Vendas hoje</div><div className="v">{brl(vh.total)}</div><div className="s">{vh.n} pedidos</div></div>
        <div className="card kpi"><div className="k">Últimos 7 dias</div><div className="v">{brl(v7.total)}</div><div className={`s ${varSem >= 0 ? 'up' : 'down'}`}>{varSem >= 0 ? '+' : ''}{varSem.toFixed(0)}% sobre a semana anterior</div></div>
        {b && <div className="card kpi"><div className="k">Saldo em caixa</div><div className="v">{brl(b.previsao.saldoAtual)}</div><div className="s">Em 90 dias, provável {brl(b.previsao.pontos.at(-1)!.base)}</div></div>}
        {b && <div className="card kpi"><div className="k">A receber vencido</div><div className="v">{brl(vencido.reduce((s, c) => s + c.valor, 0))}</div><div className="s">{new Set(vencido.map((c) => c.clienteId)).size} clientes</div></div>}
        {!b && f && <div className="card kpi"><div className="k">Mensagens sem resposta</div><div className="v">{f.length}</div><div className="s">na fila de urgência</div></div>}
      </div>
      <div className="grid g2">
        {b && <section className="card" aria-labelledby="h-risco"><div className="card-h"><h2 id="h-risco">Clientes com risco de atraso</h2><Link className="btn line sm" href="/cobranca">Abrir cobrança</Link></div>
          {b.riscos.filter((r) => r.piorando || r.nivel === 'alto').slice(0, 5).map((r) => <p key={r.clienteId} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}><strong>{nomes.get(r.clienteId)?.nome}</strong> <span className={`tag ${r.nivel === 'alto' ? 'bad' : 'warn'}`}>risco {r.nivel === 'alto' ? 'alto' : 'médio'}</span><br /><span className="muted">{r.motivo}</span></p>)}
        </section>}
        {f && <section className="card" aria-labelledby="h-fila"><div className="card-h"><h2 id="h-fila">Quem precisa de resposta primeiro</h2><Link className="btn line sm" href="/central?aba=fila">Abrir fila</Link></div>
          {f.length === 0 ? <p className="muted">Nenhuma mensagem esperando.</p> : f.map(({ m, u }) => <p key={m.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}><Link href={`/central/${m.id}`}><strong>{m.autorNome}</strong></Link> <span className={`tag ${u.score >= 60 ? 'bad' : u.score >= 35 ? 'warn' : 'n'}`}>{u.score}</span><br /><span className="muted">{u.motivo}</span></p>)}
        </section>}
        {b && <section className="card" aria-labelledby="h-pagar"><h2 id="h-pagar">Contas a pagar nos próximos 7 dias</h2>
          {pagar7.length === 0 ? <p className="muted">Nada vence nesta semana.</p> : <div className="tbl-wrap"><table><tbody>{pagar7.map((c) => <tr key={c.id}><td>{c.descricao}</td><td>{dataBR(c.vencimento)}</td><td className="num">{brl(c.valor)}</td></tr>)}</tbody></table></div>}
        </section>}
      </div>
    </>
  );
}
