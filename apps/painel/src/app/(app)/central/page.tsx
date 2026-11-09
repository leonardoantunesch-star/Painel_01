import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { analisarPendentes, fila, temas } from '@/lib/dados';
import { db, mensagens, TEMAS, nomeMes, type Analise } from '@eder/db';
import { and, desc, eq, gte, ilike, lt, sql, type SQL } from 'drizzle-orm';
import { Mini } from '@/components/graficos';
import { Registrar } from './registrar';

export const metadata = { title: 'Central de clientes' };
const CANAL: Record<string, string> = { avaliacao: 'Avaliação', email: 'E-mail', pesquisa: 'Pesquisa', whatsapp: 'WhatsApp', site: 'Site' };
const TOM: Record<string, [string, string]> = { furioso: ['bad', 'Furioso'], confuso: ['warn', 'Confuso'], elogio: ['ok', 'Elogio'], neutro: ['n', 'Neutro'] };
const ABAS = [['entrada', 'Caixa de entrada'], ['fila', 'Fila de urgência'], ['assuntos', 'O que mais dói'], ['registrar', 'Registrar mensagem']];

function Obs({ a }: { a: Analise | null }) {
  if (!a) return null;
  return <div className="obs">{a.observacoes.map((o, i) => <span key={i} className={`tag ${o.tipo === 'positivo' ? 'ok' : 'bad'}`}>{o.tipo === 'positivo' ? '+ ' : '− '}{o.tema}: “{o.trecho}”</span>)}</div>;
}

export default async function Central({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await exigir('central');
  const sp = await searchParams; const aba = sp.aba ?? 'entrada';
  return (
    <>
      <div className="top"><div><h1>Central de clientes</h1><p>Todas as mensagens em um lugar, lidas uma a uma, com o que mais incomoda os clientes.</p></div></div>
      <nav className="filtros" aria-label="Seções da central">{ABAS.map(([k, n]) => <Link key={k} className={`btn sm ${aba === k ? '' : 'line'}`} href={`/central?aba=${k}`} aria-current={aba === k ? 'page' : undefined}>{n}</Link>)}</nav>
      {aba === 'entrada' && <Entrada sp={sp} />}
      {aba === 'fila' && <Fila />}
      {aba === 'assuntos' && <Assuntos />}
      {aba === 'registrar' && <section className="card"><h2>Registrar mensagem</h2><div style={{ marginTop: 10 }}><Registrar /></div></section>}
    </>
  );
}

async function Entrada({ sp }: { sp: Record<string, string | undefined> }) {
  await analisarPendentes();
  const cond: SQL[] = [];
  if (sp.canal && CANAL[sp.canal]) cond.push(eq(mensagens.canal, sp.canal as never));
  if (sp.status && ['nova', 'respondida', 'arquivada'].includes(sp.status)) cond.push(eq(mensagens.status, sp.status as never));
  if (sp.cliente) cond.push(ilike(mensagens.autorNome, `%${sp.cliente.replace(/[%_]/g, '')}%`));
  if (sp.mes && /^\d{4}-\d{2}$/.test(sp.mes)) { const ini = new Date(sp.mes + '-01T00:00:00-03:00'); const fim = new Date(ini); fim.setMonth(fim.getMonth() + 1); cond.push(gte(mensagens.recebidaEm, ini), lt(mensagens.recebidaEm, fim)); }
  if (sp.assunto && Object.keys(TEMAS).includes(sp.assunto)) cond.push(sql`${mensagens.analise}->'observacoes' @> ${JSON.stringify([{ tema: sp.assunto }])}::jsonb`);
  const ms = await db.select().from(mensagens).where(cond.length ? and(...cond) : undefined).orderBy(desc(mensagens.recebidaEm)).limit(100);
  const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return d.toISOString().slice(0, 7); });
  return (
    <section aria-labelledby="h-ent">
      <h2 id="h-ent" className="sr">Caixa de entrada</h2>
      <form className="filtros card" method="get" aria-label="Filtros">
        <input type="hidden" name="aba" value="entrada" />
        <div className="field"><label htmlFor="f-canal">Canal</label><select id="f-canal" name="canal" defaultValue={sp.canal ?? ''}><option value="">Todos</option>{Object.entries(CANAL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="field"><label htmlFor="f-assunto">Assunto</label><select id="f-assunto" name="assunto" defaultValue={sp.assunto ?? ''}><option value="">Todos</option>{Object.keys(TEMAS).map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="field"><label htmlFor="f-cli">Cliente</label><input id="f-cli" name="cliente" defaultValue={sp.cliente ?? ''} maxLength={60} /></div>
        <div className="field"><label htmlFor="f-mes">Mês</label><select id="f-mes" name="mes" defaultValue={sp.mes ?? ''}><option value="">Todos</option>{meses.map((m) => <option key={m} value={m}>{nomeMes(m)}</option>)}</select></div>
        <div className="field"><label htmlFor="f-st">Situação</label><select id="f-st" name="status" defaultValue={sp.status ?? ''}><option value="">Todas</option><option value="nova">Sem resposta</option><option value="respondida">Respondidas</option><option value="arquivada">Arquivadas</option></select></div>
        <button className="btn">Filtrar</button><Link className="btn line" href="/central?aba=entrada">Limpar</Link>
      </form>
      <p className="muted" role="status" style={{ margin: '10px 0' }}>{ms.length} mensage{ms.length === 1 ? 'm' : 'ns'}</p>
      <ul className="list">{ms.map((m) => { const [c, t] = TOM[m.analise?.tom ?? 'neutro']; return (
        <li key={m.id} className="msg">
          <div className="meta"><Link href={`/central/${m.id}`}><strong style={{ color: 'var(--ink)' }}>{m.autorNome}</strong></Link><span className="tag n">{CANAL[m.canal]}</span><span className={`tag ${c}`}>{t}</span>{m.nota !== null && <span>Nota {m.nota}/5</span>}<span>{m.recebidaEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</span>{m.status === 'nova' ? <span className="tag ac">Sem resposta</span> : <span className="tag n">{m.status === 'respondida' ? 'Respondida' : 'Arquivada'}</span>}</div>
          <p>{m.texto}</p><Obs a={m.analise} />
        </li>); })}</ul>
    </section>
  );
}

async function Fila() {
  const f = await fila(50);
  return (
    <section className="card" aria-labelledby="h-fila">
      <h2 id="h-fila">Fila de urgência</h2>
      <p className="muted" style={{ marginBottom: 10 }}>Ordem pelo risco de perder o cliente. A nota soma: tom da mensagem, quantidade de problemas, horas sem resposta, se é avaliação pública, nota baixa, quanto o cliente já comprou e se ele fala em Procon, Reclame Aqui ou desistir.</p>
      {f.length === 0 ? <p className="muted">Nenhuma mensagem esperando resposta.</p> :
        <ol className="list">{f.map(({ m, u }, i) => <li key={m.id} className="msg" style={{ gridTemplateColumns: 'auto 1fr auto', alignItems: 'center', display: 'grid', gap: 14 }}>
          <span className="score" style={{ background: u.score >= 60 ? 'var(--bad-soft)' : u.score >= 35 ? 'var(--warn-soft)' : '#EAEAEA', color: u.score >= 60 ? 'var(--bad)' : u.score >= 35 ? 'var(--warn)' : 'var(--ink-2)' }} aria-label={`Prioridade ${i + 1}, nota de risco ${u.score}`}>{u.score}</span>
          <div><strong>{m.autorNome}</strong> <span className="muted">· {CANAL[m.canal]}</span><p>{u.motivo}</p></div>
          <Link className="btn sm" href={`/central/${m.id}`}>Responder</Link></li>)}</ol>}
    </section>
  );
}

async function Assuntos() {
  const t = await temas(6);
  const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 5 + i); return d.toISOString().slice(0, 7); });
  return (
    <>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <div className="card kpi"><div className="k">Nota média das avaliações</div><div className="v">{t.notaGeral ? t.notaGeral.toFixed(1) : '–'}<span className="muted"> /5</span></div><div className="s">{t.totalAvaliacoes} avaliações em 6 meses</div></div>
        <div className="card kpi"><div className="k">Problema que mais se repete</div><div className="v" style={{ fontSize: 20 }}>{t.lista[0]?.tema ?? '–'}</div><div className="s">{t.lista[0] ? `${t.lista[0].ocorrencias} vezes, ${t.lista[0].clientes} clientes` : ''}</div></div>
        <div className="card kpi"><div className="k">Atraso médio das entregas (mês)</div><div className="v">{t.entregas.at(-1) ? t.entregas.at(-1)!.atrasoMedio.toFixed(1) + ' dias' : '–'}</div><div className="s">{t.entregas.at(-1) ? `${t.entregas.at(-1)!.atrasadas} de ${t.entregas.at(-1)!.total} entregas atrasaram` : ''}</div></div>
      </div>
      <section className="card" style={{ marginBottom: 16 }} aria-labelledby="h-ass"><h2 id="h-ass">O que mais dói nos clientes</h2>
        <div className="tbl-wrap"><table><thead><tr><th>Assunto</th><th className="num">Reclamações</th><th className="num">Clientes atingidos</th><th className="num">Nota média de quem reclamou</th><th>Evolução mês a mês</th><th>Exemplos</th></tr></thead><tbody>
          {t.lista.map((x) => <tr key={x.tema}><td><Link href={`/central?aba=entrada&assunto=${encodeURIComponent(x.tema)}`}><strong>{x.tema}</strong></Link>{x.positivos > 0 && <><br /><span className="muted">{x.positivos} elogios</span></>}</td><td className="num">{x.ocorrencias}</td><td className="num">{x.clientes}</td>
            <td className="num">{x.notaMedia !== null ? `${x.notaMedia.toFixed(1)} (${x.avaliacoes})` : '–'}</td>
            <td><Mini valores={meses.map((m) => x.porMes[m] ?? 0)} rotulos={meses.map((m) => nomeMes(m).slice(0, 3))} titulo={`Reclamações de ${x.tema} por mês`} /></td>
            <td className="muted">{x.exemplos.map((e) => `“${e}”`).join(' · ')}</td></tr>)}
        </tbody></table></div>
      </section>
      <section className="card" aria-labelledby="h-ent2"><h2 id="h-ent2">Atraso das entregas</h2>
        <div className="tbl-wrap"><table><thead><tr><th>Mês do prazo</th><th className="num">Entregas</th><th className="num">Atrasadas</th><th className="num">Atraso médio</th></tr></thead><tbody>
          {t.entregas.map((e) => <tr key={e.mes}><td>{nomeMes(e.mes)}</td><td className="num">{e.total}</td><td className="num">{e.atrasadas} ({Math.round((e.atrasadas / Math.max(1, e.total)) * 100)}%)</td><td className="num">{e.atrasoMedio.toFixed(1)} dias</td></tr>)}
        </tbody></table></div>
      </section>
    </>
  );
}
