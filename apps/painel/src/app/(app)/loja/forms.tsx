'use client';
import { useActionState } from 'react';
import type { Vitrine } from '@eder/db';
import { salvarCapa, salvarAvisos, salvarSecoes } from './actions';

const ini: { erro: string; ok: string; v?: Record<string, string> } = { erro: '', ok: '' };
// Depois de um erro, os campos mostram o que a pessoa digitou (o React limpa o formulário ao enviar).
const valor = (st: typeof ini, id: string, padrao: string) => st.v?.[id] ?? padrao;
function Retorno({ st }: { st: typeof ini }) {
  return <>{st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}</>;
}
function Campo({ id, rot, dica, ...p }: { id: string; rot: string; dica?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <div className="field"><label htmlFor={id}>{rot}</label><input id={id} name={id} aria-describedby={dica ? `${id}-d` : undefined} {...p} />{dica && <small id={`${id}-d`} className="muted">{dica}</small>}</div>;
}

export function FormCapa({ v }: { v: Vitrine['capa'] }) {
  const [st, acao, pend] = useActionState(salvarCapa, ini);
  return (
    <form action={acao} className="grid" style={{ gap: 12 }} key={JSON.stringify(st)}>
      <Campo id="titulo" rot="Título" defaultValue={valor(st, 'titulo', v.titulo)} required minLength={3} maxLength={70} dica="Aparece em letras grandes sobre as fotos." />
      <Campo id="subtitulo" rot="Subtítulo" defaultValue={valor(st, 'subtitulo', v.subtitulo)} maxLength={160} />
      <div className="grid g2" style={{ gap: 12 }}>
        <Campo id="botao1" rot="Texto do 1º link" defaultValue={valor(st, 'botao1', v.botao1)} maxLength={30} />
        <Campo id="link1" rot="Endereço do 1º link" defaultValue={valor(st, 'link1', v.link1)} maxLength={300} placeholder="/?c=Novidades" />
        <Campo id="botao2" rot="Texto do 2º link" defaultValue={valor(st, 'botao2', v.botao2)} maxLength={30} dica="Deixe vazio para mostrar só um link." />
        <Campo id="link2" rot="Endereço do 2º link" defaultValue={valor(st, 'link2', v.link2)} maxLength={300} placeholder="/?c=Camisetas" />
      </div>
      <Retorno st={st} />
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Salvando…' : 'Salvar capa'}</button>
    </form>
  );
}

export function FormAvisos({ avisos }: { avisos: Vitrine['avisos'] }) {
  const [st, acao, pend] = useActionState(salvarAvisos, ini);
  return (
    <form action={acao} className="grid" style={{ gap: 12 }} key={JSON.stringify(st)}>
      {[0, 1, 2, 3].map((i) => (
        <fieldset key={i} className="linha-aviso">
          <legend className="sr">Aviso {i + 1}</legend>
          <Campo id={`aviso${i}`} rot={`Aviso ${i + 1}`} defaultValue={valor(st, `aviso${i}`, avisos[i]?.texto ?? '')} maxLength={90} />
          <Campo id={`link${i}`} rot="Link (opcional)" defaultValue={valor(st, `link${i}`, avisos[i]?.link ?? '')} maxLength={300} placeholder="https://…" />
        </fieldset>
      ))}
      <Retorno st={st} />
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Salvando…' : 'Salvar avisos'}</button>
    </form>
  );
}

export function FormSecoes({ v }: { v: Vitrine }) {
  const [st, acao, pend] = useActionState(salvarSecoes, ini);
  return (
    <form action={acao} className="grid" style={{ gap: 12 }} key={JSON.stringify(st)}>
      <div className="grid g2" style={{ gap: 12 }}>
        <Campo id="dTitulo" rot="Título da vitrine de destaques" defaultValue={valor(st, 'dTitulo', v.destaques.titulo)} maxLength={50} />
        <Campo id="dTexto" rot="Frase da vitrine de destaques" defaultValue={valor(st, 'dTexto', v.destaques.texto)} maxLength={120} />
      </div>
      <Campo id="sTitulo" rot="Título do texto sobre a loja" defaultValue={valor(st, 'sTitulo', v.sobre.titulo)} maxLength={90} />
      <div className="field"><label htmlFor="sTexto">Texto sobre a loja</label><textarea id="sTexto" name="sTexto" defaultValue={valor(st, 'sTexto', v.sobre.texto)} maxLength={1200} aria-describedby="sTexto-d" /><small id="sTexto-d" className="muted">Cada linha vira um parágrafo.</small></div>
      <Retorno st={st} />
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Salvando…' : 'Salvar seções'}</button>
    </form>
  );
}
