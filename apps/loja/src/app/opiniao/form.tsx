'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { enviarOpiniao } from './actions';

export function FormOpiniao() {
  const [st, acao, pend] = useActionState(enviarOpiniao, { erro: '', ok: false });
  if (st.ok) return <p className="ok" role="status">Obrigado! Sua mensagem chegou à equipe da loja.</p>;
  return (
    <form action={acao} className="form box">
      <div className="field"><label htmlFor="o-nome">Seu nome <span className="hint">(obrigatório)</span></label><input type="text" id="o-nome" name="nome" maxLength={80} required autoComplete="name" /></div>
      <div className="field"><label htmlFor="o-contato">WhatsApp ou e-mail <span className="hint">(opcional, se quiser resposta)</span></label><input type="text" id="o-contato" name="contato" maxLength={120} /></div>
      <fieldset><legend>Nota <span className="hint">(opcional)</span></legend><div className="opcoes">{['1', '2', '3', '4', '5'].map((n) => <label key={n}><input type="radio" name="nota" value={n} /><span>{n}</span></label>)}</div></fieldset>
      <div className="field"><label htmlFor="o-texto">Conte como foi <span className="hint">(obrigatório)</span></label><textarea id="o-texto" name="texto" maxLength={2000} required /></div>
      <div className="sr" aria-hidden="true"><label htmlFor="o-site">Não preencha</label><input type="text" id="o-site" name="site" tabIndex={-1} autoComplete="off" /></div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}
      <button className="btn" disabled={pend}>{pend ? 'Enviando...' : 'Enviar opinião'}</button>
      <p className="small">Sua mensagem fica só com a equipe da loja, para melhorar o atendimento. Não é publicada. <Link href="/privacidade">Privacidade</Link></p>
    </form>
  );
}
