import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { db, relatorios, usuarios, brl, dataBR, hoje, addDias, nomeMes } from '@eder/db';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { Imprimir } from './imprimir';
import { LogoCompleta } from '@/components/Marca';
import { dadosRelatorio, configRelatorios, modeloRelatorio, CANAL } from '@/lib/relatorios';
import { salvarAutomaticos } from './actions';
import { EnviarAgora } from './envio';

export const metadata = { title: 'Relatório' };

export default async function Relatorio({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await exigir('diretoria');
  const p = (await searchParams).p === 'mes' ? 'mes' : 'semana';
  const fim = hoje(), ini = addDias(fim, p === 'mes' ? -29 : -6);
  const [d, auto, lista, donosWa] = await Promise.all([
    dadosRelatorio(ini, fim), configRelatorios(),
    db.select({ id: relatorios.id, tipo: relatorios.tipo, periodo: relatorios.periodo, enviadoPara: relatorios.enviadoPara, criadoEm: relatorios.criadoEm }).from(relatorios).orderBy(desc(relatorios.criadoEm)).limit(12),
    db.select({ n: usuarios.nome }).from(usuarios).where(and(eq(usuarios.papel, 'dono'), eq(usuarios.ativo, true), isNotNull(usuarios.whatsapp))),
  ]);
  const modelo = !!modeloRelatorio();
  return (
    <article style={{ maxWidth: 860 }}>
      <LogoCompleta className="rel-logo" />
      <div className="top"><div><h1>Relatório {p === 'mes' ? 'do mês' : 'da semana'}</h1><p>Eder Modas · {dataBR(ini)} a {dataBR(fim)}</p></div><Imprimir /></div>
      <nav className="filtros no-print" aria-label="Período"><Link className={`btn sm ${p === 'semana' ? '' : 'line'}`} href="/relatorio" aria-current={p === 'semana' ? 'page' : undefined}>Últimos 7 dias</Link><Link className={`btn sm ${p === 'mes' ? '' : 'line'}`} href="/relatorio?p=mes" aria-current={p === 'mes' ? 'page' : undefined}>Últimos 30 dias</Link></nav>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card kpi"><div className="k">Vendas</div><div className="v">{brl(d.total)}</div><div className="s">{d.pedidos} pedidos · ticket {brl(d.ticket)}</div></div>
        <div className="card kpi"><div className="k">Entradas no caixa</div><div className="v up">{brl(d.entradas)}</div></div>
        <div className="card kpi"><div className="k">Saídas</div><div className="v down">{brl(d.saidas)}</div></div>
        <div className="card kpi"><div className="k">Resultado</div><div className={`v ${d.entradas - d.saidas >= 0 ? 'up' : 'down'}`}>{brl(d.entradas - d.saidas)}</div></div>
      </div>
      <div className="grid g2" style={{ marginBottom: 16 }}>
        <section className="card"><h2>Vendas por canal</h2><table><tbody>{d.canais.map(([k, v]) => <tr key={k}><td>{CANAL[k]}</td><td className="num">{brl(v)}</td><td className="num">{Math.round((v / Math.max(1, d.total)) * 100)}%</td></tr>)}</tbody></table></section>
        <section className="card"><h2>Produtos que mais venderam</h2><table><tbody>{d.topProd.map(([n, r]) => <tr key={n}><td>{n}</td><td className="num">{r.q} un.</td><td className="num">{brl(r.v)}</td></tr>)}</tbody></table></section>
        <section className="card"><h2>Saídas por categoria</h2><table><tbody>{d.saidasCat.map(([k, v]) => <tr key={k}><td>{k}</td><td className="num">{brl(v)}</td></tr>)}</tbody></table></section>
        <section className="card"><h2>Cobrança</h2><table><tbody><tr><td>Recebido de parcelas no período</td><td className="num">{brl(d.recebido)}</td></tr><tr><td>Total vencido hoje</td><td className="num">{brl(d.vencido)}</td></tr></tbody></table></section>
      </div>
      <section className="card" style={{ marginBottom: 16 }}><h2>Clientes: críticas que mais se repetiram</h2>
        <p className="muted" style={{ marginBottom: 8 }}>{d.mensagens} mensagens recebidas · {d.elogios} elogios{d.notaMedia != null ? ` · nota média ${d.notaMedia.toFixed(1)} em ${d.avaliacoes} avaliações` : ''}</p>
        {d.temas.length ? <table><tbody>{d.temas.map(([t, n]) => <tr key={t}><td>{t}</td><td className="num">{n} {n === 1 ? 'vez' : 'vezes'}</td></tr>)}</tbody></table> : <p className="muted">Nenhuma crítica no período.</p>}
      </section>
      <section className="card no-print" aria-labelledby="h-auto"><h2 id="h-auto">Relatórios automáticos no WhatsApp</h2>
        <p className="muted">Toda segunda às 8h chega o resumo da semana anterior (segunda a domingo). Todo dia 1 chega o PDF do mês anterior, com curva ABC e produtos parados. Os dois vão com o PDF anexo para {donosWa.length ? donosWa.map((x) => x.n).join(', ') : 'o dono'}.</p>
        {!donosWa.length && <div className="alerta warn" role="status">Cadastre o WhatsApp do dono em Configurações → Pessoas com acesso para receber os relatórios.</div>}
        {!modelo && <div className="alerta info" role="status">O envio pelo WhatsApp ainda não está configurado (precisa do modelo aprovado pela Meta em WA_TEMPLATE_RELATORIO). Enquanto isso, os relatórios são gerados e ficam para baixar aqui.</div>}
        <form action={salvarAutomaticos} className="row" style={{ gap: 16, alignItems: 'center', margin: '10px 0' }}>
          <label className="row" style={{ gap: 6 }}><input type="checkbox" name="semanal" defaultChecked={auto.semanal} /> Resumo semanal (segunda)</label>
          <label className="row" style={{ gap: 6 }}><input type="checkbox" name="mensal" defaultChecked={auto.mensal} /> PDF mensal (dia 1)</label>
          <button className="btn sm">Salvar</button>
        </form>
        <EnviarAgora />
        <h3 style={{ marginTop: 16 }}>Gerados</h3>
        {lista.length === 0 ? <p className="muted">Nenhum relatório gerado ainda.</p> : <div className="tbl-wrap"><table><thead><tr><th>Período</th><th>Gerado em</th><th>Envio</th><th>PDF</th></tr></thead><tbody>
          {lista.map((r) => <tr key={r.id}><td>{r.tipo === 'semana' ? `Semana de ${dataBR(r.periodo)}` : `Mês ${nomeMes(r.periodo)}`}</td><td>{r.criadoEm.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}</td>
            <td>{r.enviadoPara.length === 0 ? '–' : r.enviadoPara.map((e, i) => <span key={i} className={`tag ${e.ok ? 'ok' : 'warn'}`} title={e.erro} style={{ marginRight: 4 }}>{e.ok ? `Enviado a ${e.nome}` : 'Não enviado'}</span>)}</td>
            <td><a href={`/relatorio/pdf/${r.id}`} target="_blank" rel="noopener">Baixar PDF<span className="sr"> de {r.tipo === 'semana' ? `semana de ${dataBR(r.periodo)}` : nomeMes(r.periodo)} (abre em nova aba)</span></a></td></tr>)}
        </tbody></table></div>}
      </section>
    </article>
  );
}
