'use client';
import { useActionState } from 'react';
import { perguntar } from './actions';

export function Assistente() {
  const [st, acao, pend] = useActionState(perguntar, { pergunta: '', resposta: '', fonte: '' });
  return (
    <div className="chat">
      <form action={acao} className="row">
        <div className="field" style={{ flex: '1 1 260px' }}><label htmlFor="pergunta">Pergunte sobre a loja</label><input id="pergunta" name="pergunta" maxLength={300} placeholder="Quanto vendi hoje? Quem está me devendo?" required /></div>
        <button className="btn" disabled={pend}>{pend ? 'Pensando...' : 'Perguntar'}</button>
      </form>
      <div aria-live="polite">{st.resposta && <div className="bolha"><p className="muted" style={{ marginBottom: 4 }}>{st.pergunta}</p><p>{st.resposta}</p>{st.fonte && <p className="muted" style={{ marginTop: 4 }}>{st.fonte === 'ia' ? 'Resposta da IA com os dados do painel.' : 'Resposta automática agora. A pergunta também foi para a IA, que responde na próxima rodada (lista abaixo).'}</p>}</div>}</div>
    </div>
  );
}
