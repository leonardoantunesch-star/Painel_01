import { AbasVendas } from './abas';
import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { db, pedidos, usuarios, brl } from '@eder/db';
import { desc, eq, getTableColumns, type SQL } from 'drizzle-orm';
import { nomesClientes } from '@/lib/dados';
import { mudarPedido } from './actions';

export const metadata = { title: 'Pedidos' };
const ST: Record<string, [string, string]> = { aguardando: ['warn', 'Aguardando pagamento'], pago: ['ac', 'Pago'], enviado: ['n', 'Enviado'], entregue: ['ok', 'Entregue'], cancelado: ['n', 'Cancelado'] };
const CANAL: Record<string, string> = { loja: 'Loja online', whatsapp: 'WhatsApp', balcao: 'Balcão', maquininha: 'Maquininha', marketplace: 'Marketplace' };

function Acao({ id, acao, rotulo, linha = true, extra }: { id: number; acao: string; rotulo: string; linha?: boolean; extra?: React.ReactNode }) {
  return <form action={mudarPedido} className="row" style={{ gap: 6 }}><input type="hidden" name="id" value={id} /><input type="hidden" name="acao" value={acao} />{extra}<button className={`btn sm ${linha ? 'line' : ''}`}>{rotulo}</button></form>;
}

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ st?: string; nova?: string }> }) {
  const u = await exigir('pedidos');
  const sp = await searchParams; const st = sp.st ?? 'aguardando';
  const cond: SQL | undefined = ST[st] ? eq(pedidos.status, st as never) : undefined;
  // A lista não precisa da coluna nova de checkout: funciona também antes da migração da loja.
  const { checkout: _checkout, ...camposPedidos } = getTableColumns(pedidos);
  const [ps, nomes, us] = await Promise.all([db.select(camposPedidos).from(pedidos).where(cond).orderBy(desc(pedidos.criadoEm)).limit(80), nomesClientes(), db.select({ id: usuarios.id, nome: usuarios.nome }).from(usuarios)]);
  const vend = new Map(us.map((x) => [x.id, x.nome]));
  const fin = u.papel !== 'atendimento';
  return (
    <>
      <div className="top"><div><h1>Vendas</h1><p>Pedidos da loja online e dos outros canais. Ao confirmar o pagamento, o valor entra no caixa.</p></div></div>
      <AbasVendas atual="pedidos" papel={u.papel} />
      {sp.nova && /^EM\d+$/.test(sp.nova) && <div className="alerta ok" role="status">Venda {sp.nova} registrada.</div>}
      <nav className="filtros" aria-label="Situação">{[['aguardando', 'Aguardando pagamento'], ['pago', 'Pagos'], ['enviado', 'Enviados'], ['entregue', 'Entregues'], ['todos', 'Todos']].map(([k, n]) => <Link key={k} className={`btn sm ${st === k ? '' : 'line'}`} href={`/pedidos?st=${k}`} aria-current={st === k ? 'page' : undefined}>{n}</Link>)}</nav>
      <div className="card tbl-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Itens</th><th className="num">Total</th><th>Situação</th><th>Ações</th></tr></thead><tbody>
        {ps.length === 0 && <tr><td colSpan={6} className="muted">Nenhum pedido nesta situação.</td></tr>}
        {ps.map((p) => { const c = p.clienteId ? nomes.get(p.clienteId) : null; const [cls, rot] = ST[p.status]; return (
          <tr key={p.id}>
            <td><strong>{p.codigo}</strong><br /><span className="muted">{CANAL[p.canal]}{p.vendedorId && vend.get(p.vendedorId) ? ` · ${vend.get(p.vendedorId)}` : ''} · {p.criadoEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</span></td>
            <td>{c?.nome ?? <span className="muted">Sem cadastro</span>}{c?.telefone && <><br /><a href={`https://wa.me/55${c.telefone.replace(/^55/, '')}`} target="_blank" rel="noopener">{c.telefone}</a></>}{p.entrega === 'entrega' && p.endereco && <><br /><span className="muted">Entrega: {p.endereco}</span></>}</td>
            <td>{p.itens.map((i, k) => <div key={k}>{i.qtd}x {i.nome} ({i.tamanho})</div>)}</td>
            <td className="num">{brl(p.total)}</td>
            <td><span className={`tag ${cls}`}>{rot}</span>{p.pagamento === 'crediario' && <><br /><span className="muted">Crediário</span></>}</td>
            <td style={{ display: 'grid', gap: 6 }}>
              {p.status === 'aguardando' && fin && <Acao id={p.id} acao="pago" rotulo="Confirmar pagamento" linha={false} />}
              {p.status === 'aguardando' && fin && p.clienteId && <Acao id={p.id} acao="crediario" rotulo="Vender no crediário" extra={<><label className="sr" htmlFor={`parc-${p.id}`}>Parcelas</label><select id={`parc-${p.id}`} name="parcelas" defaultValue="3" style={{ width: 70, minHeight: 34 }}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}x</option>)}</select></>} />}
              {p.status === 'pago' && <Acao id={p.id} acao="enviado" rotulo="Marcar como enviado" />}
              {(p.status === 'pago' || p.status === 'enviado') && <Acao id={p.id} acao="entregue" rotulo="Marcar como entregue" />}
              {p.status === 'aguardando' && fin && <Acao id={p.id} acao="cancelado" rotulo="Cancelar e devolver ao estoque" />}
            </td>
          </tr>); })}
      </tbody></table></div>
    </>
  );
}
