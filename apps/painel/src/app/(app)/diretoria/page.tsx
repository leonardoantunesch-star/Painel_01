import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { db, resumos, perguntas, dataBR } from '@eder/db';
import { desc } from 'drizzle-orm';
import { iaLigada, statusCowork } from '@/lib/ia';
import { gerarResumo, pedirResumoIA } from './actions';
import { Assistente } from './assistente';
import { Botao } from './botao';

export const metadata = { title: 'IA e diretoria' };
const TITULOS = /^(Resumo em uma frase|Vendas|Caixa e previsão|Cobrança|Clientes.*|Decisões sugeridas)\s*:?$/i;
function Texto({ t }: { t: string }) {
  return <div style={{ display: 'grid', gap: 4 }}>{t.split('\n').map((l, i) => l.trim() === '' ? <span key={i} style={{ height: 6 }} /> : TITULOS.test(l.replace(/[#*]/g, '').trim()) ? <h3 key={i} style={{ marginTop: 6 }}>{l.replace(/[#*]/g, '').trim()}</h3> : <p key={i}>{l.replace(/\*\*/g, '')}</p>)}</div>;
}

export default async function Diretoria() {
  await exigir('diretoria');
  const [rs, ps, cw] = await Promise.all([db.select().from(resumos).orderBy(desc(resumos.criadoEm)).limit(6), db.select().from(perguntas).orderBy(desc(perguntas.feitaEm)).limit(8), statusCowork()]);
  return (
    <>
      <div className="top"><div><h1>IA e diretoria</h1><p>O resumo da semana em um botão, perguntas rápidas sobre a loja e os relatórios para a reunião.</p></div></div>
      {!iaLigada && (cw.ativo
        ? <div className="alerta ok" role="status">IA pela sua assinatura Claude (Cowork): última rodada em {new Date(cw.ultima!).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}. Ela lê as mensagens, escreve as cobranças e responde os pedidos abaixo a cada rodada.</div>
        : <div className="alerta info" role="status">A IA ainda não rodou: os textos abaixo são automáticos. A IA entra pela tarefa agendada do Cowork (sua assinatura Claude) ou pela chave da API da Anthropic.</div>)}
      <div className="grid g21" style={{ marginBottom: 16 }}>
        <section className="card" aria-labelledby="h-res"><div className="card-h"><h2 id="h-res">Resumo da diretoria</h2><div className="row"><form action={gerarResumo}><Botao /></form>{!iaLigada && <form action={pedirResumoIA}><button className="btn line">Pedir resumo à IA</button></form>}</div></div>
          {rs[0] ? <><p className="muted" style={{ marginBottom: 8 }}>Gerado em {rs[0].criadoEm.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} · {rs[0].fonte === 'ia' ? 'escrito pela IA' : 'texto automático'}</p><Texto t={rs[0].texto} /></> : <p className="muted">Toque em "Gerar resumo da semana".</p>}
        </section>
        <div className="grid" style={{ alignContent: 'start' }}>
          <section className="card" aria-labelledby="h-ass"><h2 id="h-ass">Assistente do dono</h2><Assistente /><p className="muted" style={{ marginTop: 10 }}>Pelo WhatsApp: cadastre seu número em Configurações e mande a pergunta para o número da loja. Mande "resumo" para receber o resumo da semana.</p></section>
          <section className="card" aria-labelledby="h-rel"><h2 id="h-rel">Relatórios para a diretoria</h2><p className="muted" style={{ marginBottom: 10 }}>Abra e use "Salvar em PDF", ou deixe chegar sozinho no WhatsApp (semanal e mensal, configurado no relatório).</p><div className="row"><Link className="btn line" href="/relatorio?p=semana">Relatório da semana</Link><Link className="btn line" href="/relatorio?p=mes">Relatório do mês</Link></div></section>
          {ps.length > 0 && <section className="card" aria-labelledby="h-ped"><h2 id="h-ped">Pedidos para a IA</h2><ul className="list">{ps.map((x) => <li key={x.id} className="msg"><div className="meta"><span className="tag n">{x.tipo === 'resumo' ? 'Resumo' : 'Pergunta'}</span><span>{x.feitaEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</span>{x.respondidaEm ? <span className="tag ok">Respondida</span> : <span className="tag warn">Na fila</span>}</div><p><strong>{x.texto.replace(/^\[wa:[^\]]+\]\s*/, 'Pelo WhatsApp: ')}</strong></p>{x.resposta && <p className="pre">{x.resposta}</p>}</li>)}</ul></section>}
          {rs.length > 1 && <section className="card" aria-labelledby="h-ant"><h2 id="h-ant">Resumos anteriores</h2><ul className="list">{rs.slice(1).map((r) => <li key={r.id}><details className="ver"><summary>{dataBR(r.periodo)} · {r.fonte === 'ia' ? 'IA' : 'automático'}</summary><div style={{ marginTop: 6 }}><Texto t={r.texto} /></div></details></li>)}</ul></section>}
        </div>
      </div>
    </>
  );
}
