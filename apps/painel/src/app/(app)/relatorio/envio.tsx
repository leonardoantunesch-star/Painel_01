'use client';
import { useActionState } from 'react';
import { enviarAgora, type EstadoEnvio } from './actions';

export function EnviarAgora() {
  const [st, act, pend] = useActionState<EstadoEnvio, FormData>(enviarAgora, {});
  return (
    <form action={act} className="row" style={{ gap: 8, alignItems: 'center' }}>
      <button className="btn sm line" name="tipo" value="semana" disabled={pend}>Gerar e enviar a última semana</button>
      <button className="btn sm line" name="tipo" value="mes" disabled={pend}>Gerar e enviar o último mês</button>
      {pend && <span className="muted" role="status">Gerando...</span>}
      {st.msg && !pend && <p className={st.erro ? 'err' : 'tag ok'} role={st.erro ? 'alert' : 'status'} style={{ flexBasis: '100%', whiteSpace: 'normal' }}>{st.msg}</p>}
    </form>
  );
}
