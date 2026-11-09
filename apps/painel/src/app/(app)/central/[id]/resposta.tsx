'use client';
import { useState, useTransition } from 'react';
import { sugerir, salvarResposta, enviarWhatsApp } from '../actions';

export function Resposta({ id, pronta, whatsapp }: { id: number; pronta: string; whatsapp: boolean }) {
  const [erro, setErro] = useState('');
  const [txt, setTxt] = useState(pronta); const [fonte, setFonte] = useState(pronta ? 'cowork' : ''); const [pend, start] = useTransition(); const [ok, setOk] = useState('');
  return (
    <div className="grid" style={{ gap: 10 }}>
      <div className="row"><button className="btn line" onClick={() => start(async () => { const r = await sugerir(id); setTxt(r.texto); setFonte(r.fonte); })} disabled={pend}>{pend ? 'Escrevendo...' : pronta ? 'Gerar outra sugestão automática' : 'Sugerir resposta no tom certo'}</button>{fonte && <span className="muted" role="status">{fonte === 'ia' ? 'Sugestão da IA' : fonte === 'cowork' ? 'Sugestão já escrita pela IA (Cowork)' : 'Sugestão automática'}. Revise antes de enviar.</span>}</div>
      <label htmlFor="resp" className="sr">Texto da resposta</label>
      <textarea id="resp" value={txt} onChange={(e) => setTxt(e.target.value)} rows={7} placeholder="Escreva ou peça uma sugestão." />
      <div className="row">
        {whatsapp && <button className="btn" disabled={!txt.trim() || pend} onClick={() => start(async () => { const r = await enviarWhatsApp(id, txt); setErro(r.erro); })}>Enviar pelo WhatsApp Business</button>}
        <button className={`btn${whatsapp ? ' line' : ''}`} disabled={!txt.trim() || pend} onClick={() => start(async () => { await navigator.clipboard.writeText(txt).catch(() => {}); await salvarResposta(id, txt); setOk('Resposta salva e copiada. Cole no canal onde o cliente escreveu.'); })}>Copiar e marcar como respondida</button>
        {ok && <span className="up" role="status">{ok}</span>}{erro && <span className="err" role="alert">{erro}</span>}
      </div>
    </div>
  );
}
