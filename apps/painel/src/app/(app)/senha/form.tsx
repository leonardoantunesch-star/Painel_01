'use client';
import { useActionState } from 'react';
import { trocar } from './actions';

export function FormSenha() {
  const [st, acao, pend] = useActionState(trocar, { erro: '' });
  return (
    <form action={acao} className="card" style={{ maxWidth: 420, display: 'grid', gap: 12 }}>
      <div className="field"><label htmlFor="atual">Senha atual</label><input id="atual" name="atual" type="password" autoComplete="current-password" required /></div>
      <div className="field"><label htmlFor="nova">Nova senha</label><input id="nova" name="nova" type="password" autoComplete="new-password" minLength={10} required /></div>
      <div className="field"><label htmlFor="conf">Repita a nova senha</label><input id="conf" name="conf" type="password" autoComplete="new-password" minLength={10} required /></div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}
      <button className="btn" disabled={pend}>Salvar nova senha</button>
    </form>
  );
}
