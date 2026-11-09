'use client';
import { useActionState } from 'react';
import { pedirCodigo, confirmarCodigo } from './actions';

export function Entrar() {
  const [a, pedir, p1] = useActionState(pedirCodigo, { erro: '', aviso: '', telefone: '' });
  const [b, confirmar, p2] = useActionState(confirmarCodigo, { erro: '', aviso: '', telefone: '' });
  const etapa2 = !!a.aviso || !!b.aviso;
  const tel = b.telefone || a.telefone;
  return etapa2 ? (
    <form action={confirmar} className="form box" key="c">
      <p role="status">{a.aviso || b.aviso}</p>
      <input type="hidden" name="telefone" value={tel} />
      <div className="field"><label htmlFor="codigo">Código de 6 números</label><input type="text" id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" required aria-describedby="erro-c" /></div>
      <p id="erro-c" className="err" role="alert">{b.erro}</p>
      <button className="btn" disabled={p2}>{p2 ? 'Conferindo...' : 'Entrar'}</button>
    </form>
  ) : (
    <form action={pedir} className="form box" key="p">
      <div className="field"><label htmlFor="telefone">WhatsApp usado nas compras <span className="hint">(com DDD)</span></label><input type="tel" id="telefone" name="telefone" autoComplete="tel" inputMode="tel" maxLength={20} required defaultValue={a.telefone} aria-describedby="erro-p" /></div>
      <p id="erro-p" className="err" role="alert">{a.erro}</p>
      <button className="btn" disabled={p1}>{p1 ? 'Enviando...' : 'Receber código no WhatsApp'}</button>
      <p className="small">Sem senha: a cada acesso mandamos um código para o seu WhatsApp.</p>
    </form>
  );
}
