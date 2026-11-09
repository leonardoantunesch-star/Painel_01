'use client';
import { useActionState } from 'react';
import { salvarLoja, criarUsuario } from './actions';
import type { Loja } from '@/lib/dados';

export function FormLoja({ l }: { l: Loja }) {
  const [st, acao, pend] = useActionState(salvarLoja, { erro: '', ok: '' });
  const f = (id: keyof Loja, rot: string, extra: object = {}) => <div className="field"><label htmlFor={`lj-${id}`}>{rot}</label><input id={`lj-${id}`} name={id} defaultValue={l[id]} {...extra} /></div>;
  return (
    <form action={acao} className="grid" style={{ gap: 10 }}>
      <div className="grid g2" style={{ gap: 10 }}>{f('nome', 'Nome da loja', { required: true, maxLength: 60 })}{f('whatsapp', 'WhatsApp (com DDD)', { inputMode: 'tel', placeholder: '37 99999-9999' })}{f('pix', 'Chave Pix (aparece nas cobranças)', { maxLength: 80 })}{f('email', 'E-mail de atendimento', { type: 'email' })}{f('cidade', 'Cidade')}{f('instagram', 'Instagram')}</div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>Salvar</button>
    </form>
  );
}

export function FormUsuario() {
  const [st, acao, pend] = useActionState(criarUsuario, { erro: '', ok: '' });
  return (
    <form action={acao} className="grid" style={{ gap: 10 }}>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="u-nome">Nome</label><input id="u-nome" name="nome" required maxLength={60} /></div>
        <div className="field"><label htmlFor="u-email">E-mail</label><input id="u-email" name="email" type="email" required /></div>
        <div className="field"><label htmlFor="u-papel">Perfil</label><select id="u-papel" name="papel"><option value="atendimento">Atendimento (central de clientes)</option><option value="financeiro">Financeiro (caixa e cobrança)</option><option value="dono">Dono (tudo)</option></select></div>
      </div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>Criar usuário</button>
    </form>
  );
}
