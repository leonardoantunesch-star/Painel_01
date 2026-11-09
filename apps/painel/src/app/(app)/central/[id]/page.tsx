import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exigir } from '@/lib/auth';
import { db, mensagens, urgencia } from '@eder/db';
import { eq } from 'drizzle-orm';
import { gastoPorCliente } from '@/lib/dados';
import { iaLigada } from '@/lib/ia';
import { waEnvio } from '@/lib/whatsapp';
import { reanalisar, arquivar } from '../actions';
import { Resposta } from './resposta';

export const metadata = { title: 'Mensagem' };
const TOM: Record<string, string> = { furioso: 'Furioso', confuso: 'Confuso', elogio: 'Elogio', neutro: 'Neutro' };

export default async function Msg({ params }: { params: Promise<{ id: string }> }) {
  await exigir('central');
  const id = Number((await params).id); if (!Number.isInteger(id)) notFound();
  const [m] = await db.select().from(mensagens).where(eq(mensagens.id, id)); if (!m) notFound();
  const g = await gastoPorCliente(); const u = urgencia(m, m.clienteId ? g.mapa.get(m.clienteId) ?? 0 : 0, g.medio);
  const a = m.analise;
  return (
    <>
      <div className="top"><div><p><Link href="/central">← Central de clientes</Link></p><h1 style={{ marginTop: 6 }}>{m.autorNome}</h1><p>{m.recebidaEm.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}{m.nota !== null && ` · nota ${m.nota}/5`}</p></div>
        <form action={arquivar}><input type="hidden" name="id" value={m.id} /><button className="btn line">Arquivar</button></form></div>
      <div className="grid g2">
        <section className="card" aria-labelledby="h-msg"><h2 id="h-msg">Mensagem</h2><p className="pre" style={{ fontSize: 16 }}>{m.texto}</p>
          <p className="muted" style={{ marginTop: 12 }}>Risco de perder o cliente: <strong>{u.score}</strong>. {u.motivo}</p></section>
        <section className="card" aria-labelledby="h-leitura"><div className="card-h"><h2 id="h-leitura">Leitura da mensagem</h2><form action={reanalisar}><input type="hidden" name="id" value={m.id} /><button className="btn line sm">Ler de novo{iaLigada ? ' com IA' : ''}</button></form></div>
          <p style={{ marginBottom: 10 }}>Tom: <strong>{TOM[a?.tom ?? 'neutro']}</strong> <span className="muted">· {a?.fonte === 'ia' ? 'lida pela IA' : 'lida pelas regras automáticas (a IA relê na próxima rodada)'}</span></p>
          {a && a.observacoes.length ? <ul className="list">{a.observacoes.map((o, i) => <li key={i} className="msg" style={{ borderLeft: `4px solid ${o.tipo === 'positivo' ? 'var(--ok)' : 'var(--bad)'}` }}><strong>{o.tipo === 'positivo' ? 'Elogio' : 'Problema'}: {o.tema}</strong><span className="muted">“{o.trecho}”</span></li>)}</ul> : <p className="muted">Nenhum elogio ou problema identificado.</p>}
        </section>
      </div>
      <section className="card" style={{ marginTop: 16 }} aria-labelledby="h-resp"><h2 id="h-resp">Resposta</h2>
        {m.status === 'respondida' && m.resposta ? <><p className="tag ok" style={{ marginBottom: 8 }}>Respondida em {m.respondidaEm?.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p><p className="pre">{m.resposta}</p></> : <Resposta id={m.id} pronta={m.sugestao ?? ''} whatsapp={waEnvio() && m.canal === 'whatsapp' && !!m.autorContato && Date.now() - m.recebidaEm.getTime() < 24 * 36e5} />}
      </section>
    </>
  );
}
