'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { brl } from '@/lib/sacola';

export function PixPagamento({ chave, codigo, total, pix, link }: { chave: string; codigo: string; total: number; pix: { qr: string; qrBase64: string; expira: string }; link: string }) {
  const [pago, setPago] = useState(false); const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState('');
  useEffect(() => {
    if (pago || !chave) return;
    const t = setInterval(async () => { try { const r = await fetch('/api/pedido', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, chave }), cache: 'no-store' }); if ((await r.json()).pago) setPago(true); } catch {} }, 5000);
    return () => clearInterval(t);
  }, [chave, codigo, pago]);
  if (pago) return <div className="wrap legal" role="status"><h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Pagamento confirmado</h1><p>Recebemos o Pix do pedido {codigo}. Obrigado!</p>{link && <a className="btn" href={link} target="_blank" rel="noopener" style={{ justifySelf: 'start' }}>Combinar a entrega pelo WhatsApp</a>}<Link href="/">Voltar para a loja</Link></div>;
  return (
    <div className="wrap legal">
      <h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Pague com Pix</h1>
      <p>Pedido <strong>{codigo}</strong> · total <strong>{brl(total)}</strong>. O código vale por 30 minutos. Esta página confirma sozinha quando o pagamento chegar.</p>
      {pix.qrBase64 && <img src={`data:image/png;base64,${pix.qrBase64}`} alt="QR Code do Pix. Abra o app do seu banco e aponte a câmera." width={240} height={240} style={{ background: '#fff', padding: 12, borderRadius: 12 }} />}
      <div className="field"><label htmlFor="pix-copia">Pix copia e cola</label><textarea id="pix-copia" readOnly value={pix.qr} rows={3} /></div>
      <div className="row"><button className="btn" type="button" onClick={async () => { try { await navigator.clipboard.writeText(pix.qr); setCopiado(true); setErroCopia(''); } catch { setErroCopia('Selecione e copie o código no campo acima.'); } }}>{copiado ? 'Código copiado' : 'Copiar código Pix'}</button>{link && <a className="btn line" href={link} target="_blank" rel="noopener">Falar com a loja</a>}</div>
      {erroCopia && <p className="err" role="alert">{erroCopia}</p>}
      <p className="small" role="status" aria-live="polite">Aguardando o pagamento...</p>
    </div>
  );
}
