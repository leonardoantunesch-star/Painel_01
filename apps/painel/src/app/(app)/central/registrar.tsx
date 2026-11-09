'use client';
import { useActionState } from 'react';
import { registrar } from './actions';

export function Registrar() {
  const [st, acao, pend] = useActionState(registrar, { erro: '' });
  return (
    <form action={acao} className="grid" style={{ gap: 10 }}>
      <p className="muted">Para canais ainda sem integração automática (avaliações do Google, e-mail, pesquisas), cole aqui a mensagem do cliente. Ela entra na caixa de entrada já lida e separada em elogios e problemas.</p>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="r-canal">Canal</label><select id="r-canal" name="canal"><option value="avaliacao">Avaliação pública</option><option value="email">E-mail de suporte</option><option value="pesquisa">Pesquisa pós-entrega</option><option value="whatsapp">WhatsApp comercial</option><option value="site">Caixa de opinião do site</option></select></div>
        <div className="field"><label htmlFor="r-nome">Nome do cliente</label><input id="r-nome" name="autorNome" maxLength={80} required /></div>
        <div className="field"><label htmlFor="r-nota">Nota (1 a 5, se houver)</label><input id="r-nota" name="nota" type="number" min={1} max={5} /></div>
      </div>
      <div className="field"><label htmlFor="r-texto">Mensagem</label><textarea id="r-texto" name="texto" maxLength={3000} required /></div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Lendo a mensagem...' : 'Registrar e analisar'}</button>
    </form>
  );
}
