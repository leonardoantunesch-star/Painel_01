'use client';
import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { enviarOpiniao } from './actions';

export function FormOpiniao() {
  const [st, acao, pend] = useActionState(enviarOpiniao, { erro: '', campo: '', ok: false });
  const [nome, setNome] = useState('');
  const [contato, setContato] = useState('');
  const [nota, setNota] = useState('');
  const [texto, setTexto] = useState('');
  useEffect(() => { if (st.campo) document.getElementById(`o-${st.campo}`)?.focus(); }, [st]);
  if (st.ok) return <p className="ok" role="status">Obrigado! Sua mensagem chegou à equipe da loja.</p>;
  return (
    <form action={acao} className="form box">
      <div className="field"><label htmlFor="o-nome">Seu nome <span className="hint">(opcional)</span></label><input type="text" id="o-nome" name="nome" maxLength={80} autoComplete="name" value={nome} onChange={e => setNome(e.target.value)} /></div>
      <div className="field"><label htmlFor="o-contato">WhatsApp ou e-mail <span className="hint">(opcional, se quiser resposta)</span></label><input type="text" id="o-contato" name="contato" maxLength={120} value={contato} onChange={e => setContato(e.target.value)} aria-invalid={st.campo === 'contato' || undefined} aria-describedby={st.campo === 'contato' ? 'o-erro' : undefined} /></div>
      <fieldset><legend>Nota <span className="hint">(opcional)</span></legend><div className="opcoes">{['1', '2', '3', '4', '5'].map((n) => <label key={n}><input type="radio" name="nota" value={n} checked={nota === n} onChange={() => setNota(n)} /><span>{n}</span></label>)}</div></fieldset>
      <div className="field"><label htmlFor="o-texto">Conte como foi <span className="hint">(obrigatório)</span></label><textarea id="o-texto" name="texto" minLength={5} maxLength={2000} value={texto} onChange={e => setTexto(e.target.value)} aria-invalid={st.campo === 'texto' || undefined} aria-describedby={st.campo === 'texto' ? 'o-erro' : undefined} required /></div>
      <div className="sr" aria-hidden="true"><label htmlFor="o-site">Não preencha</label><input type="text" id="o-site" name="site" tabIndex={-1} autoComplete="off" /></div>
      {st.erro && <p id="o-erro" className="err" role="alert">{st.erro}</p>}
      <button className="btn" disabled={pend}>{pend ? 'Enviando...' : 'Enviar opinião'}</button>
      <p className="small">Sua mensagem é privada e usada para atendimento. Informe um contato se quiser resposta. Evite enviar CPF, dados bancários ou informações sensíveis. <Link href="/privacidade">Privacidade</Link></p>
    </form>
  );
}
