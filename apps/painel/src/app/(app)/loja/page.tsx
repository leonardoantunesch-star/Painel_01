import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { db, config, produtos, pedidos, montarVitrine, brl, entradasEstoque } from '@eder/db';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { FormCapa, FormAvisos, FormSecoes } from './forms';
import { alternarProduto } from './actions';

export const metadata = { title: 'Loja online' };
const LOJA = (process.env.LOJA_URL || 'https://loja-oudv.vercel.app').replace(/\/$/, '');
const ABAS = [['capa', 'Capa'], ['avisos', 'Faixa de avisos'], ['secoes', 'Seções da página'], ['produtos', 'Produtos na loja'], ['pedidos', 'Pedidos da loja']] as const;
type Aba = (typeof ABAS)[number][0];

function Liga({ id, campo, ligado, rotulo, nome }: { id: number; campo: 'ativo' | 'destaque'; ligado: boolean; rotulo: [string, string]; nome: string }) {
  return (
    <form action={alternarProduto}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="campo" value={campo} />
      <button className={`chave${ligado ? ' on' : ''}`} aria-pressed={ligado}><span aria-hidden="true" />{ligado ? rotulo[0] : rotulo[1]}<span className="sr">: {nome}</span></button>
    </form>
  );
}

export default async function LojaOnline({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  await exigir('loja');
  const sp = await searchParams;
  const aba: Aba = (ABAS.find(([k]) => k === sp.aba)?.[0]) ?? 'capa';
  const [[c], ps, resumo, recentes] = await Promise.all([
    db.select().from(config).where(eq(config.chave, 'vitrine')),
    db.select({ id: produtos.id, nome: produtos.nome, categoria: produtos.categoria, preco: produtos.preco, precoPromo: produtos.precoPromo, estoque: produtos.estoque, ativo: produtos.ativo, destaque: produtos.destaque, imagem: produtos.imagem, exemplo: produtos.exemplo }).from(produtos).orderBy(asc(produtos.categoria), asc(produtos.nome)),
    db.select({ status: pedidos.status, n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${pedidos.total}),0)::int` }).from(pedidos).where(and(eq(pedidos.canal, 'loja'), sql`${pedidos.criadoEm} > now() - interval '30 days'`)).groupBy(pedidos.status),
    aba === 'pedidos' ? db.select({ id: pedidos.id, codigo: pedidos.codigo, total: pedidos.total, status: pedidos.status, criadoEm: pedidos.criadoEm, itens: pedidos.itens, entrega: pedidos.entrega }).from(pedidos).where(eq(pedidos.canal, 'loja')).orderBy(desc(pedidos.criadoEm)).limit(15) : Promise.resolve([]),
  ]);
  const v = montarVitrine(c?.valor);
  const naLoja = ps.filter((p) => p.ativo);
  const semEstoque = naLoja.filter((p) => entradasEstoque(p.estoque).every(([, n]) => n <= 0));
  const st = (s: string) => resumo.find((r) => r.status === s) ?? { n: 0, total: 0 };
  const pagos30 = resumo.filter((r) => r.status !== 'cancelado' && r.status !== 'aguardando');
  const ST: Record<string, [string, string]> = { aguardando: ['warn', 'Aguardando pagamento'], pago: ['ac', 'Pago, separar'], enviado: ['n', 'Enviado'], entregue: ['ok', 'Entregue'], cancelado: ['n', 'Cancelado'] };

  return (
    <>
      <div className="top">
        <div><h1>Loja online</h1><p>O que o cliente vê no site: capa, avisos, textos, peças à venda e os pedidos que chegam por lá.</p></div>
        <a className="btn line" href={LOJA} target="_blank" rel="noopener noreferrer">Abrir a loja<span className="sr"> (abre em nova aba)</span></a>
      </div>

      <div className="grid g4" style={{ marginBottom: 18 }}>
        <div className="card kpi"><div className="k">Peças à venda</div><div className="v">{naLoja.length}</div><div className="s">{ps.length - naLoja.length} escondidas</div></div>
        <div className="card kpi"><div className="k">Sem estoque</div><div className="v">{semEstoque.length}</div><div className="s">aparecem, mas não dá para comprar</div></div>
        <div className="card kpi"><div className="k">Aguardando pagamento</div><div className="v">{st('aguardando').n}</div><div className="s">{brl(st('aguardando').total)} nos últimos 30 dias</div></div>
        <div className="card kpi"><div className="k">Vendido pela loja</div><div className="v">{brl(pagos30.reduce((s, r) => s + r.total, 0))}</div><div className="s">{pagos30.reduce((s, r) => s + r.n, 0)} pedidos em 30 dias</div></div>
      </div>

      <nav className="filtros abas" aria-label="Partes da loja online">{ABAS.map(([k, n]) => <Link key={k} className={`btn sm ${aba === k ? '' : 'line'}`} href={`/loja?aba=${k}`} aria-current={aba === k ? 'page' : undefined}>{n}</Link>)}</nav>

      {aba === 'capa' && <div className="grid g21">
        <section className="card" aria-labelledby="h-capa"><h2 id="h-capa">Capa da página inicial</h2><FormCapa v={v.capa} /></section>
        <aside className="card previa" aria-labelledby="h-previa"><h2 id="h-previa">Como fica</h2>
          <div className="previa-capa" aria-hidden="true"><b>{v.capa.titulo}</b>{v.capa.subtitulo && <span>{v.capa.subtitulo}</span>}<i>{v.capa.botao1}{v.capa.botao2 && <> &nbsp;·&nbsp; {v.capa.botao2}</>}</i></div>
          <p className="muted" style={{ marginTop: 12 }}>A prévia mostra o texto salvo. As três fotos da capa continuam as mesmas.</p>
        </aside>
      </div>}

      {aba === 'avisos' && <section className="card" aria-labelledby="h-av"><div className="card-h"><h2 id="h-av">Faixa preta do topo</h2><span className="muted">Os avisos trocam sozinhos a cada 5 segundos.</span></div><FormAvisos avisos={v.avisos} /></section>}

      {aba === 'secoes' && <section className="card" aria-labelledby="h-sec"><h2 id="h-sec">Seções da página inicial</h2><FormSecoes v={v} /></section>}

      {aba === 'produtos' && <section className="card" aria-labelledby="h-pl">
        <div className="card-h"><h2 id="h-pl">Produtos na loja</h2><Link className="btn line sm" href="/produtos">Editar preço, fotos e tamanhos</Link></div>
        <p className="muted" style={{ marginBottom: 12 }}>Escolha o que aparece no site e o que entra na vitrine de destaques. A mudança vale na hora.</p>
        <div className="tbl-wrap"><table><thead><tr><th>Peça</th><th className="num">Preço</th><th>Estoque</th><th>No site</th><th>Destaque</th></tr></thead><tbody>
          {ps.map((p) => { const tot = entradasEstoque(p.estoque).reduce((s, [, n]) => s + n, 0); return (
            <tr key={p.id}>
              <td><div className="peca">{p.imagem && !p.imagem.endsWith('.svg') ? <img src={p.imagem} alt="" width={44} height={55} loading="lazy" /> : <span className="peca-sem" aria-hidden="true" />}<span><strong>{p.nome}</strong><br /><span className="muted">{p.categoria}{p.exemplo ? ' · exemplo' : ''}</span></span></div></td>
              <td className="num">{p.precoPromo ? <><s className="muted">{brl(p.preco)}</s><br />{brl(p.precoPromo)}</> : brl(p.preco)}</td>
              <td>{tot > 0 ? <span className="tag ok">{tot} un.</span> : <span className="tag warn">Sem estoque</span>}</td>
              <td><Liga id={p.id} campo="ativo" ligado={p.ativo} rotulo={['Na loja', 'Escondido']} nome={p.nome} /></td>
              <td><Liga id={p.id} campo="destaque" ligado={p.destaque} rotulo={['Em destaque', 'Normal']} nome={p.nome} /></td>
            </tr>); })}
        </tbody></table></div>
      </section>}

      {aba === 'pedidos' && <section className="card" aria-labelledby="h-pd">
        <div className="card-h"><h2 id="h-pd">Últimos pedidos feitos no site</h2><Link className="btn line sm" href="/pedidos">Abrir vendas</Link></div>
        <div className="tbl-wrap"><table><thead><tr><th>Pedido</th><th>Itens</th><th>Entrega</th><th className="num">Total</th><th>Situação</th></tr></thead><tbody>
          {recentes.length === 0 && <tr><td colSpan={5} className="muted">Nenhum pedido pelo site ainda.</td></tr>}
          {recentes.map((p) => <tr key={p.id}><td><strong>{p.codigo}</strong><br /><span className="muted">{p.criadoEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</span></td><td>{p.itens.map((i, k) => <div key={k}>{i.qtd}x {i.nome} ({i.tamanho})</div>)}</td><td>{p.entrega === 'entrega' ? 'Entrega' : 'Retirada'}</td><td className="num">{brl(p.total)}</td><td><span className={`tag ${ST[p.status][0]}`}>{ST[p.status][1]}</span></td></tr>)}
        </tbody></table></div>
      </section>}
    </>
  );
}
