'use client';
import { useState, useTransition } from 'react';
import { gerarCobranca, registrarCobranca, enviarModeloCobranca } from './actions';

type R = Awaited<ReturnType<typeof gerarCobranca>>;
const soDigitos = (t: string) => t.replace(/\D/g, '');

export function Gerar({ id, rotulo }: { id: number; rotulo: string }) {
  const [r, setR] = useState<(R & { canal: 'whatsapp' | 'email' }) | null>(null);
  const [texto, setTexto] = useState('');
  const [pend, start] = useTransition();
  const [copiado, setCopiado] = useState(false);
  const [env, setEnv] = useState({ erro: '', ok: '' });
  const gerar = (canal: 'whatsapp' | 'email') => start(async () => { const x = await gerarCobranca(id, canal); setR({ ...x, canal }); setTexto('texto' in x ? x.texto ?? '' : ''); setCopiado(false); });
  const link = r && 'texto' in r ? (r.canal === 'whatsapp'
    ? `https://wa.me/${r.telefone ? '55' + soDigitos(r.telefone).replace(/^55/, '') : ''}?text=${encodeURIComponent(texto)}`
    : `mailto:${r.email ?? ''}?subject=${encodeURIComponent(r.assunto ?? '')}&body=${encodeURIComponent(texto)}`) : '';
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div className="row"><button className="btn line sm" onClick={() => gerar('whatsapp')} disabled={pend} aria-label={`Mensagem de WhatsApp para ${rotulo}`}>WhatsApp</button><button className="btn line sm" onClick={() => gerar('email')} disabled={pend} aria-label={`E-mail para ${rotulo}`}>E-mail</button>{pend && <span className="muted" role="status">Escrevendo...</span>}</div>
      {r && (r.erro ? <p className="err" role="alert">{r.erro}</p> : <div className="msg" role="region" aria-label={`Mensagem para ${rotulo}`}>
        <div className="meta"><span className="tag ac">{r.etapa}</span><span>{r.fonte === 'ia' ? 'Escrita pela IA' : r.fonte === 'cowork' ? 'Escrita pela IA (Cowork)' : 'Texto automático'}</span>{r.assunto && <span>Assunto: {r.assunto}</span>}</div>
        <label className="sr" htmlFor={`t-${id}`}>Texto da mensagem</label>
        <textarea id={`t-${id}`} value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} />
        <div className="row">
          <a className="btn sm" href={link} target="_blank" rel="noopener" onClick={() => registrarCobranca(id, r.canal, r.etapa ?? '')}>{r.canal === 'whatsapp' ? 'Abrir no WhatsApp' : 'Abrir no e-mail'}</a>
          <button className="btn line sm" onClick={async () => { await navigator.clipboard.writeText(texto); setCopiado(true); }}>{copiado ? 'Copiado' : 'Copiar texto'}</button>
          {r.canal === 'whatsapp' && 'modelo' in r && r.modelo && <button className="btn line sm" disabled={pend} onClick={() => start(async () => setEnv(await enviarModeloCobranca(id)))}>Enviar modelo aprovado (WhatsApp Business)</button>}
          {env.ok && <span className="up" role="status">{env.ok}</span>}{env.erro && <span className="err" role="alert">{env.erro}</span>}
          {r.canal === 'whatsapp' && !r.telefone && <span className="muted">Cliente sem telefone cadastrado: o WhatsApp abre para você escolher o contato.</span>}
        </div>
      </div>)}
    </div>
  );
}
