import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { base, fila, vendas, nomesClientes, operacao } from '@/lib/dados';
import { GraficoSemanas, Barras } from '@/components/graficos';
import { brl, dataBR, hoje, addDias } from '@eder/db';

export const metadata = { title: 'Visão geral' };
const CANAL: Record<string, string> = { loja: 'Loja online', whatsapp: 'WhatsApp', balcao: 'Balcão', maquininha: 'Maquininha', marketplace: 'Marketplace' };
const ST: Record<string, [string, string]> = { aguardando: ['warn', 'Aguardando pagamento'], pago: ['ac', 'Pago, a separar'], enviado: ['n', 'Enviado'], entregue: ['ok', 'Entregue'], cancelado: ['n', 'Cancelado'] };

// Cartão da faixa de operação: número grande, explicação curta e o atalho para resolver.
function Op({ href, k, v, s, tom }: { href: string; k: string; v: React.ReactNode; s: string; tom?: 'warn' | 'bad' }) {
  return <Link className={`card kpi op${tom ? ' ' + tom : ''}`} href={href}><span className="k">{k}</span><span className="v">{v}</span><span className="s">{s}</span><span className="op-ir" aria-hidden="true">→</span></Link>;
}

export default async function Inicio({ searchParams }: { searchParams: Promise<{ 'sem-acesso'?: string }> }) {
  const u = await exigir('inicio');
  const sp = await searchParams;
  const fin = u.papel !== 'atendimento', at = u.papel !== 'financeiro', dono = u.papel === 'dono';
  const H = hoje();
  const [vh, v7, v7a, b, f, nomes, op] = await Promise.all([vendas(0), vendas(6), vendas(13, 6), fin ? base() : null, at ? fila(5) : null, nomesClientes(), operacao()]);
  const varSem = v7a.total ? ((v7.total - v7a.total) / v7a.total) * 100 : 0;
  const vencido = b ? b.receber.filter((c) => !c.pagoEm && c.vencimento < H) : [];
  const pagar7 = b ? b.cs.filter((c) => c.tipo === 'pagar' && !c.pagoEm && c.vencimento >= H && c.vencimento < addDias(H, 7)) : [];
  const primeiro = u.nome.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || 'olá';
  const hora = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Sao_Paulo' }));
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <>
      <div className="top">
        <div><p className="sobre-t">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })}</p><h1>{saud}, {primeiro}</h1></div>
        <div className="row atalhos">
          <Link className="btn" href="/pedidos/nova">Nova venda</Link>
          <Link className="btn line" href="/pedidos/estoque">Entrada de estoque</Link>
          {dono && <Link className="btn line" href="/loja">Editar a loja</Link>}
        </div>
      </div>
      {sp['sem-acesso'] && <div className="alerta warn" role="status">Seu perfil não tem acesso a essa área.</div>}
      {b?.previsao.alerta && <div className="alerta bad" role="status"><strong>Atenção ao caixa:</strong>&nbsp;no cenário {b.previsao.alerta.cenario}, o saldo fica negativo na semana de {dataBR(b.previsao.alerta.semana)} ({brl(b.previsao.alerta.saldo)}). <Link href="/caixa">Ver previsão</Link></div>}

      <h2 className="faixa-t">Operação</h2>
      <div className="grid g4 faixa">
        <Op href="/pedidos?st=aguardando" k="Aguardando pagamento" v={op.aguardando.n} s={op.aguardando.n ? `${brl(op.aguardando.total)} em aberto` : 'Nenhum pedido parado'} tom={op.aguardando.n ? 'warn' : undefined} />
        <Op href="/pedidos?st=pago" k="Pagos para separar" v={op.separar.n} s={op.separar.n ? 'Separe e envie ou avise a retirada' : 'Tudo separado'} />
        <Op href="/pedidos?st=enviado" k="A caminho do cliente" v={op.enviados.n} s="Marque como entregue ao chegar" />
        {at ? <Op href="/central?aba=fila" k="Mensagens novas" v={op.mensagensNovas} s={op.mensagensNovas ? 'Clientes esperando resposta' : 'Nenhuma esperando'} tom={op.mensagensNovas ? 'warn' : undefined} />
          : <Op href="/pedidos/estoque" k="Peças sem estoque" v={op.semEstoque.length} s="À venda, mas não dá para comprar" tom={op.semEstoque.length ? 'bad' : undefined} />}
      </div>

      <h2 className="faixa-t">Vendas e dinheiro</h2>
      <div className="grid g4 faixa">
        <div className="card kpi"><div className="k">Vendas hoje</div><div className="v">{brl(vh.total)}</div><div className="s">{vh.n} {vh.n === 1 ? 'pedido' : 'pedidos'}</div></div>
        <div className="card kpi"><div className="k">Últimos 7 dias</div><div className="v">{brl(v7.total)}</div><div className={`s ${v7a.total ? (varSem >= 0 ? 'up' : 'down') : ''}`}>{v7a.total ? `${varSem >= 0 ? '+' : ''}${varSem.toFixed(0)}% sobre a semana anterior` : 'Sem vendas na semana anterior'}</div></div>
        <div className="card kpi"><div className="k">Ticket médio (30 dias)</div><div className="v">{brl(op.ticket)}</div><div className="s">{op.pedidos30} pedidos no mês</div></div>
        {b ? <div className="card kpi"><div className="k">Saldo em caixa</div><div className="v">{brl(b.previsao.saldoAtual)}</div><div className="s">{vencido.length ? `${brl(vencido.reduce((s, c) => s + c.valor, 0))} a receber vencido` : 'Nada a receber vencido'}</div></div>
          : <Op href="/pedidos/estoque" k="Peças sem estoque" v={op.semEstoque.length} s="À venda, mas não dá para comprar" tom={op.semEstoque.length ? 'bad' : undefined} />}
      </div>

      <h2 className="faixa-t">Desempenho</h2>
      <div className="grid g21 faixa">
        <section className="card" aria-labelledby="h-sem"><div className="card-h"><h3 id="h-sem">Vendas por semana</h3><span className="muted">Últimas 8 semanas</span></div><GraficoSemanas dados={op.vendasSemana} /></section>
        <section className="card" aria-labelledby="h-and"><div className="card-h"><h3 id="h-and">Andamento dos pedidos</h3><span className="muted">30 dias</span></div>
          <Barras itens={op.andamento30.map((a) => ({ rotulo: ST[a.status][1], valor: a.n, tom: a.status === 'aguardando' ? 'warn' : a.status === 'entregue' ? 'ok' : a.status === 'cancelado' ? 'apagado' : undefined, href: a.status === 'cancelado' ? undefined : `/pedidos?st=${a.status}` }))} />
          <h3 style={{ margin: '22px 0 10px' }}>Por canal</h3>
          {op.canais.length ? <Barras formato="brl" itens={op.canais.map((c) => ({ rotulo: CANAL[c.canal] ?? c.canal, valor: c.total }))} /> : <p className="muted">Sem vendas nos últimos 30 dias.</p>}
        </section>
      </div>

      <div className="grid g3 faixa">
        <section className="card" aria-labelledby="h-top"><div className="card-h"><h3 id="h-top">Mais vendidos</h3><span className="muted">30 dias</span></div>
          {op.maisVendidos.length === 0 ? <p className="muted">Ainda sem vendas no mês.</p> : <ol className="ranking">{op.maisVendidos.map((p) => <li key={p.nome}><span>{p.nome}</span><b>{p.q} un.</b></li>)}</ol>}
        </section>
        <section className="card" aria-labelledby="h-est"><div className="card-h"><h3 id="h-est">Estoque</h3><Link className="btn line sm" href="/pedidos/estoque">Dar entrada</Link></div>
          {op.semEstoque.length === 0 && op.acabando.length === 0 ? <p className="muted">Nenhuma peça acabando.</p> : <ul className="ranking">
            {op.semEstoque.slice(0, 4).map((p) => <li key={p.id}><span>{p.nome}</span><span className="tag bad">Zerado</span></li>)}
            {op.acabando.slice(0, Math.max(0, 6 - Math.min(4, op.semEstoque.length))).map((p) => <li key={p.id}><span>{p.nome}</span><span className="tag warn">{p.baixos.map(([t, n]) => `${t}: ${n}`).join(' · ')}</span></li>)}
          </ul>}
          {op.semEstoque.length > 4 && <p className="muted" style={{ marginTop: 10 }}>E mais {op.semEstoque.length - 4} sem estoque.</p>}
        </section>
        <section className="card" aria-labelledby="h-ult"><div className="card-h"><h3 id="h-ult">Últimos pedidos</h3><Link className="btn line sm" href="/pedidos?st=todos">Ver todos</Link></div>
          {op.ultimos.length === 0 ? <p className="muted">Nenhum pedido ainda.</p> : <ul className="ranking">{op.ultimos.map((p) => <li key={p.id}><span><strong>{p.codigo}</strong><br /><small className="muted">{CANAL[p.canal]} · {p.criadoEm.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' })}</small></span><span className="ult-d"><b>{brl(p.total)}</b><span className={`tag ${ST[p.status][0]}`}>{ST[p.status][1]}</span></span></li>)}</ul>}
        </section>
      </div>

      {(b || f) && <>
        <h2 className="faixa-t">Clientes e contas</h2>
        <div className="grid g2 faixa">
          {b && <section className="card" aria-labelledby="h-risco"><div className="card-h"><h3 id="h-risco">Clientes com risco de atraso</h3><Link className="btn line sm" href="/cobranca">Abrir cobrança</Link></div>
            {b.riscos.filter((r) => r.piorando || r.nivel === 'alto').length === 0 ? <p className="muted">Nenhum cliente com risco agora.</p> : <ul className="ranking">{b.riscos.filter((r) => r.piorando || r.nivel === 'alto').slice(0, 5).map((r) => <li key={r.clienteId}><span><strong>{nomes.get(r.clienteId)?.nome}</strong><br /><small className="muted">{r.motivo}</small></span><span className={`tag ${r.nivel === 'alto' ? 'bad' : 'warn'}`}>risco {r.nivel === 'alto' ? 'alto' : 'médio'}</span></li>)}</ul>}
          </section>}
          {f && <section className="card" aria-labelledby="h-fila"><div className="card-h"><h3 id="h-fila">Quem precisa de resposta primeiro</h3><Link className="btn line sm" href="/central?aba=fila">Abrir fila</Link></div>
            {f.length === 0 ? <p className="muted">Nenhuma mensagem esperando.</p> : <ul className="ranking">{f.map(({ m, u }) => <li key={m.id}><span><Link href={`/central/${m.id}`}><strong>{m.autorNome}</strong></Link><br /><small className="muted">{u.motivo}</small></span><span className={`tag ${u.score >= 60 ? 'bad' : u.score >= 35 ? 'warn' : 'n'}`}>{u.score}</span></li>)}</ul>}
          </section>}
          {b && <section className="card" aria-labelledby="h-pagar"><div className="card-h"><h3 id="h-pagar">Contas a pagar em 7 dias</h3><Link className="btn line sm" href="/caixa">Abrir caixa</Link></div>
            {pagar7.length === 0 ? <p className="muted">Nada vence nesta semana.</p> : <div className="tbl-wrap"><table><tbody>{pagar7.map((c) => <tr key={c.id}><td>{c.descricao}</td><td>{dataBR(c.vencimento)}</td><td className="num">{brl(c.valor)}</td></tr>)}</tbody></table></div>}
          </section>}
        </div>
      </>}
    </>
  );
}
