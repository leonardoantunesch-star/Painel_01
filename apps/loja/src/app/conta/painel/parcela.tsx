'use client';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { pagarParcela, salvarEmail } from '../actions';

export function PagarParcela({ id, rotulo }: { id: number; rotulo: string }) {
  const [pix, setPix] = useState<{ qr: string; qrBase64: string } | null>(null); const [erro, setErro] = useState(''); const [email, setEmail] = useState('');
  const [pago, setPago] = useState(false); const [pend, start] = useTransition(); const [copiado, setCopiado] = useState(false);
  useEffect(() => { if (!pix || pago) return; const t = setInterval(async () => { try { const r = await fetch(`/api/conta?p=${id}`, { cache: 'no-store' }); if ((await r.json()).pago) setPago(true); } catch {} }, 5000); return () => clearInterval(t); }, [pix, pago, id]);
  if (pago) return <p className="ok" role="status">Pagamento recebido. Obrigado!</p>;
  if (pix) return (
    <div className="form" role="region" aria-label={`Pix de ${rotulo}`}>
      {pix.qrBase64 && <img src={`data:image/png;base64,${pix.qrBase64}`} alt="QR Code do Pix. Abra o app do banco e aponte a câmera." width={200} height={200} style={{ background: '#fff', padding: 10, borderRadius: 12 }} />}
      <div className="field"><label htmlFor={`copia-${id}`}>Pix copia e cola</label><textarea id={`copia-${id}`} readOnly value={pix.qr} rows={3} /></div>
      <button className="btn line" type="button" onClick={async () => { await navigator.clipboard.writeText(pix.qr).catch(() => {}); setCopiado(true); }}>{copiado ? 'Código copiado' : 'Copiar código Pix'}</button>
      <p className="small" aria-live="polite">Aguardando o pagamento. Esta parte atualiza sozinha.</p>
    </div>
  );
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await pagarParcela(id, email); if (r.pix) setPix(r.pix); else setErro(r.erro ?? ''); }); }}>
      <button className="btn" disabled={pend} aria-label={`Pagar com Pix: ${rotulo}`}>{pend ? 'Gerando...' : 'Pagar com Pix'}</button>
      {erro && <p className="err" role="alert">{erro}</p>}
    </form>
  );
}

export function EmailPix() {
  const [st, acao, pend] = useActionState(salvarEmail, { erro: '' });
  return (
    <form action={acao} className="row" style={{ alignItems: 'end' }}>
      <div className="field" style={{ flex: '1 1 260px' }}><label htmlFor="email-pix">E-mail para os comprovantes do Pix</label><input type="email" id="email-pix" name="email" required maxLength={120} autoComplete="email" /></div>
      <button className="btn line" disabled={pend}>Salvar e-mail</button>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}
    </form>
  );
}
