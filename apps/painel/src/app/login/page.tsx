'use client';
import { useActionState } from 'react';
import { entrar } from './actions';
import { LogoCompleta } from '@/components/Marca';

export default function Login() {
  const [st, acao, pend] = useActionState(entrar, { erro: '', email: '' });
  return (
    <main className="entrada">
      <div className="entrada-foto"><img src="/vitrine/caramelo-vitrine-1080.webp" srcSet="/vitrine/caramelo-vitrine-640.webp 640w, /vitrine/caramelo-vitrine-1080.webp 1080w" sizes="(max-width: 860px) 100vw, 52vw" width={1440} height={1920} alt="" fetchPriority="high" /></div>
      <div className="entrada-form">
        <form autoComplete="off" action={acao} aria-labelledby="t">
          <LogoCompleta className="login-logo" />
          <div><h1 id="t">Painel de gestão</h1><p className="muted" style={{ marginTop: 8, fontSize: 15 }}>Entre com o e-mail e a senha da sua conta.</p></div>
          <div className="field"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="off" required defaultValue={st.email} key={st.email} aria-describedby={st.erro ? 'erro' : undefined} /></div>
          <div className="field"><label htmlFor="senha">Senha</label><input id="senha" name="senha" type="password" autoComplete="off" required /></div>
          {st.erro && <p id="erro" className="err" role="alert">{st.erro}</p>}
          <button className="btn" disabled={pend}>{pend ? 'Entrando...' : 'Entrar'}</button>
        </form>
      </div>
    </main>
  );
}
