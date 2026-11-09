'use client';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useSacola, esvaziar, brl } from '@/lib/sacola';
import { fecharPedido, usaPix, type Resultado } from './actions';
import { PixPagamento } from './pix';

export default function Finalizar() {
  const itens = useSacola();
  const [entrega, setEntrega] = useState<'retirada' | 'entrega'>('retirada');
  const [r, setR] = useState<Resultado | null>(null);
  const [pend, start] = useTransition();
  const [pix, setPix] = useState(false);
  useEffect(() => { usaPix().then(setPix); }, []);
  if (r?.codigo && r.pix) return <PixPagamento codigo={r.codigo} total={r.total!} pix={r.pix} link={r.link ?? ''} />;
  if (r?.codigo) return (
    <div className="wrap legal" role="status">
      <h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Pedido {r.codigo} registrado</h1>
      <p>Total das peças: <strong>{brl(r.total!)}</strong>. {r.pixErro ? 'Não conseguimos gerar o Pix agora: combine o pagamento com a loja.' : 'Agora é só combinar o pagamento e a entrega com a loja.'}</p>
      {r.link ? <a className="btn" href={r.link} target="_blank" rel="noopener" style={{ justifySelf: 'start' }}>Combinar pelo WhatsApp</a> : <p>A loja vai chamar você no WhatsApp que você informou.</p>}
      <Link href="/">Voltar para a loja</Link>
    </div>
  );
  return (
    <div className="wrap cart">
      <section aria-labelledby="h-fin"><h1 id="h-fin" style={{ fontSize: 'clamp(30px,4vw,44px)', marginBottom: 16 }}>Finalizar pedido</h1>
        {itens.length === 0 ? <p>Sua sacola está vazia. <Link href="/#produtos">Ver as peças</Link></p> :
        <form className="form box" noValidate onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); start(async () => {
          const res = await fecharPedido({ nome: f.get('nome'), whatsapp: f.get('whatsapp'), email: f.get('email') || undefined, entrega, endereco: f.get('endereco') || undefined, site: f.get('site') || undefined, itens: itens.map((i) => ({ produtoId: i.produtoId, tamanho: i.tamanho, cor: i.cor, qtd: i.qtd })) });
          setR(res); if (res.codigo) esvaziar(); else if (res.campo) document.getElementById(res.campo)?.focus(); }); }}>
          <div className="field"><label htmlFor="nome">Seu nome <span className="hint">(obrigatório)</span></label><input type="text" id="nome" name="nome" autoComplete="name" maxLength={80} required aria-invalid={r?.campo === 'nome' || undefined} aria-describedby="erro" /></div>
          <div className="field"><label htmlFor="whatsapp">WhatsApp com DDD <span className="hint">(obrigatório, para combinar pagamento e entrega)</span></label><input type="tel" id="whatsapp" name="whatsapp" autoComplete="tel" inputMode="tel" maxLength={20} required aria-invalid={r?.campo === 'whatsapp' || undefined} aria-describedby="erro" /></div>
          {pix && <div className="field"><label htmlFor="email">E-mail <span className="hint">(obrigatório, para o comprovante do Pix)</span></label><input type="email" id="email" name="email" autoComplete="email" maxLength={120} required aria-invalid={r?.campo === 'email' || undefined} aria-describedby="erro" /></div>}
          <fieldset><legend>Como prefere receber</legend><div className="opcoes">
            <label><input type="radio" name="entrega" value="retirada" checked={entrega === 'retirada'} onChange={() => setEntrega('retirada')} /><span>Retirar na loja</span></label>
            <label><input type="radio" name="entrega" value="entrega" checked={entrega === 'entrega'} onChange={() => setEntrega('entrega')} /><span>Receber em casa</span></label></div></fieldset>
          {entrega === 'entrega' && <div className="field"><label htmlFor="endereco">Endereço de entrega <span className="hint">(rua, número, bairro e cidade)</span></label><input type="text" id="endereco" name="endereco" autoComplete="street-address" maxLength={200} aria-invalid={r?.campo === 'endereco' || undefined} aria-describedby="erro" /></div>}
          <div className="sr" aria-hidden="true"><label htmlFor="site">Não preencha</label><input type="text" id="site" name="site" tabIndex={-1} autoComplete="off" /></div>
          <p id="erro" className="err" role="alert">{r?.erro ?? ''}</p>
          <button className="btn" disabled={pend}>{pend ? 'Registrando...' : pix ? 'Registrar pedido e pagar com Pix' : 'Registrar pedido'}</button>
          <p className="small">{pix ? 'Usamos seu nome, WhatsApp, e-mail e endereço só para preparar, cobrar pelo Pix (Mercado Pago) e entregar o pedido.' : 'Usamos seu nome, WhatsApp e endereço só para preparar e entregar o pedido.'} Não pedimos CPF nem dados de cartão aqui. <Link href="/privacidade">Política de privacidade</Link></p>
        </form>}
      </section>
      {itens.length > 0 && <aside className="box" aria-labelledby="h-res"><h2 id="h-res" style={{ fontSize: 28, marginBottom: 10 }}>Seu pedido</h2>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>{itens.map((i) => <li key={i.produtoId + i.tamanho + i.cor} className="row" style={{ justifyContent: 'space-between' }}><span>{i.qtd}x {i.nome} ({i.tamanho})</span><span className="preco">{brl(i.preco * i.qtd)}</span></li>)}</ul>
        <p className="row" style={{ justifyContent: 'space-between', marginTop: 12, borderTop: '1px solid var(--line)', paddingTop: 12 }}><span>Total das peças</span><strong className="preco">{brl(itens.reduce((s, i) => s + i.preco * i.qtd, 0))}</strong></p></aside>}
    </div>
  );
}
