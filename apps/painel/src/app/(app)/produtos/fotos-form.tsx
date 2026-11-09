'use client';
import { useActionState } from 'react';
import { enviarFotos, removerFoto, tornarCapa } from './fotos';

export function Fotos({ produtoId, nome, fotos }: { produtoId: number; nome: string; fotos: { id: number }[] }) {
  const [st, acao, pend] = useActionState(enviarFotos, { erro: '', ok: '' });
  return (
    <div className="grid" style={{ gap: 10 }}>
      <h3>Fotos</h3>
      {fotos.length > 0 ? <ul className="row" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{fotos.map((f, i) => (
        <li key={f.id} style={{ display: 'grid', gap: 6, width: 120 }}>
          <img src={`/img/${f.id}`} alt={`Foto ${i + 1} de ${nome}`} width={120} height={150} style={{ objectFit: 'cover', borderRadius: 0, background: '#EAEAEA' }} />
          {i === 0 ? <span className="tag ac">Capa</span> : <form action={tornarCapa}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="produtoId" value={produtoId} /><button className="btn line sm" aria-label={`Usar foto ${i + 1} como capa`}>Usar como capa</button></form>}
          <form action={removerFoto}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="produtoId" value={produtoId} /><button className="btn line sm" aria-label={`Remover foto ${i + 1}`}>Remover</button></form>
        </li>))}</ul> : <p className="muted">Sem fotos: a loja mostra a ilustração.</p>}
      <form action={acao} className="row" key={st.ok}>
        <input type="hidden" name="produtoId" value={produtoId} />
        <div className="field" style={{ flex: '1 1 240px' }}><label htmlFor={`fotos-${produtoId}`}>Enviar fotos (até 8, JPG, PNG, WebP ou HEIC, até 10 MB cada)</label><input id={`fotos-${produtoId}`} name="fotos" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" multiple required /></div>
        <button className="btn" disabled={pend}>{pend ? 'Enviando...' : 'Enviar fotos'}</button>
      </form>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
    </div>
  );
}
