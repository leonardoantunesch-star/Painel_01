'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useSacola, esvaziar, brl } from '@/lib/sacola';
import { resumoCompra, freteGratis } from '@/lib/precos';
import { contato, whatsappUrl } from '@/lib/contato';
import { fecharPedido, usaPix, type Resultado } from './actions';
import { PixPagamento } from './pix';
type Frete = { id: number; nome: string; valor: number; dias: number; token: string };

export default function Finalizar() {
  const itens = useSacola();
  const [entrega, setEntrega] = useState<'retirada' | 'entrega'>('retirada');
  const [pagamento, setPagamento] = useState<'pix' | 'cartao'>('pix');
  const [cep, setCep] = useState('');
  const [cotacao, setCotacao] = useState<{ key: string; opcoes: Frete[] } | null>(null);
  const [servico, setServico] = useState<number>();
  const [consultando, setConsultando] = useState(false);
  const [erroFrete, setErroFrete] = useState('');
  const [r, setR] = useState<Resultado | null>(null);
  const [pend, start] = useTransition();
  const [online, setOnline] = useState<boolean | null>(null);
  const chave = useRef('');
  const entrada = useRef<unknown>(null);
  useEffect(() => {
    try {
      chave.current = sessionStorage.getItem('eder-checkout-chave') || crypto.randomUUID();
      sessionStorage.setItem('eder-checkout-chave', chave.current);
    } catch { chave.current = crypto.randomUUID(); }
    usaPix().then(setOnline).catch(() => setOnline(false));
  }, []);
  const cepLimpo = cep.replace(/\D/g, '');
  const key = JSON.stringify([cepLimpo, itens.map(i => [i.produtoId,i.qtd,i.preco])]);
  const opcoes = cotacao?.key === key ? cotacao.opcoes : [];
  const escolhido = entrega === 'entrega' ? opcoes.find(o => o.id === servico) : undefined;
  const resumo = resumoCompra(itens, pagamento, escolhido?.valor || 0);
  const enviar = (dados: unknown) => start(async () => {
    let res: Resultado;
    try { res = await fecharPedido(dados); }
    catch { res = { erro: 'Não foi possível concluir o pedido agora. Tente novamente.' }; }
    setR(res);
    if (res.codigo && !res.pagamentoErro) { esvaziar(); try { sessionStorage.removeItem('eder-checkout-chave'); } catch {} }
    else if (res.campo) document.getElementById(res.campo)?.focus();
  });
  if (r?.codigo && r.pix) return <PixPagamento chave={chave.current} codigo={r.codigo} total={r.total!} pix={r.pix} link={r.link || ''} />;
  if (r?.codigo) return <div className="wrap legal" role="status"><h1>Pedido {r.codigo}</h1><p>Total: <strong>{brl(r.total!)}</strong>.</p>
    {r.cartaoUrl ? <><p>Conclua o pagamento com cartão no ambiente do Mercado Pago.</p><a className="btn" href={r.cartaoUrl}>Pagar com cartão no Mercado Pago</a></> : r.pagamentoErro ? <><p>Seu pedido foi registrado, mas não conseguimos abrir o pagamento. Tente novamente sem criar outro pedido.</p><button className="btn" disabled={pend} onClick={() => enviar(entrada.current)}>{pend ? 'Aguarde...' : 'Tentar pagamento novamente'}</button></> : <p>Acompanhe o pedido na sua conta.</p>}
    <Link href="/conta">Acompanhar pedido</Link>{r.link && <a href={r.link} target="_blank" rel="noopener noreferrer">Falar com a loja</a>}</div>;
  return <div className="wrap cart">
    <section aria-labelledby="h-fin"><h1 id="h-fin" className="titulo-lista">Finalizar pedido</h1>
      {!itens.length ? <p>Sua sacola está vazia. <Link href="/?todas=1">Ver peças</Link></p> : <form className="form box" aria-describedby="finalizar-dados" onSubmit={e => {
        e.preventDefault(); const f = new FormData(e.currentTarget);
        if (entrega === 'entrega' && !escolhido) { setErroFrete('Calcule e selecione o frete.'); return; }
        const dados = { chave: chave.current, nome: f.get('nome'), whatsapp: f.get('whatsapp'), email: f.get('email'), pagamento, entrega, endereco: entrega === 'entrega' ? f.get('endereco') : undefined, cep: entrega === 'entrega' ? cepLimpo : undefined, freteToken: escolhido?.token, site: f.get('site') || undefined, itens: itens.map(i => ({ produtoId:i.produtoId,tamanho:i.tamanho,cor:i.cor,qtd:i.qtd })) };
        entrada.current = dados; enviar(dados);
      }}>
        <div className="field"><label htmlFor="nome">Nome completo</label><input id="nome" name="nome" autoComplete="name" required minLength={2} maxLength={80} /></div>
        <div className="field"><label htmlFor="whatsapp">WhatsApp com DDD</label><input id="whatsapp" name="whatsapp" aria-invalid={r?.campo === 'whatsapp' || undefined} aria-describedby={r?.campo === 'whatsapp' ? 'erro' : undefined} type="tel" autoComplete="tel" required maxLength={20} /></div>
        <div className="field"><label htmlFor="email">E-mail para o comprovante</label><input id="email" name="email" aria-invalid={r?.campo === 'email' || undefined} aria-describedby={r?.campo === 'email' ? 'erro' : undefined} type="email" autoComplete="email" required maxLength={120} /></div>
        <fieldset><legend>Como prefere receber</legend><div className="opcoes"><label><input type="radio" name="entrega" checked={entrega==='retirada'} onChange={() => setEntrega('retirada')} /><span>Retirada gratuita em Itaúna</span></label><label><input type="radio" name="entrega" checked={entrega==='entrega'} onChange={() => setEntrega('entrega')} /><span>Entrega no seu endereço</span></label></div></fieldset>
        {entrega === 'entrega' && <>
          <div className="field"><label htmlFor="cep">CEP de entrega</label><div className="row"><input id="cep" inputMode="numeric" autoComplete="postal-code" value={cep} onChange={e => setCep(e.target.value)} maxLength={9} required pattern="[0-9]{5}-?[0-9]{3}" /><button type="button" className="btn line" disabled={consultando || cepLimpo.length!==8} onClick={async () => {
            setConsultando(true); setErroFrete(''); setCotacao(null);
            try { const resp = await fetch('/api/frete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cep:cepLimpo,itens:itens.map(i=>({produtoId:i.produtoId,qtd:i.qtd}))})}); const j = await resp.json(); if(!resp.ok || j.erro) throw Error(j.erro || 'Não foi possível consultar.'); setCotacao({key,opcoes:j.opcoes}); setServico(j.opcoes[0]?.id); }
            catch(e) { setErroFrete((e as Error).message); } finally { setConsultando(false); }
          }}>{consultando?'Consultando...':'Calcular frete'}</button></div></div>
          <p className="err" role="alert">{erroFrete}</p>
          {opcoes.length>0 && <fieldset><legend>Opções de entrega</legend><div className="fretes">{opcoes.map(o=><label key={o.id}><input type="radio" name="frete" checked={servico===o.id} onChange={()=>setServico(o.id)} /><span>{o.nome} · <strong>{o.valor===0?'Grátis':brl(o.valor)}</strong><small>Estimativa: {o.dias} dias úteis após postagem.</small></span></label>)}</div></fieldset>}
          <div className="field"><label htmlFor="endereco">Endereço completo, número, complemento, bairro, cidade e UF</label><textarea id="endereco" name="endereco" autoComplete="street-address" minLength={8} maxLength={200} required rows={3} /></div>
        </>}
        <fieldset><legend>Pagamento</legend><div className="opcoes"><label><input type="radio" name="pagamento" checked={pagamento==='pix'} onChange={()=>setPagamento('pix')} /><span>Pix · 5% OFF nas peças</span></label><label><input type="radio" name="pagamento" checked={pagamento==='cartao'} onChange={()=>setPagamento('cartao')} /><span>Cartão · Mercado Pago</span></label></div></fieldset>
        <div className="sr" aria-hidden="true"><label htmlFor="site">Não preencha</label><input id="site" name="site" tabIndex={-1} autoComplete="off" /></div>
        <p id="erro" className="err" role="alert">{r?.erro || ''}</p>
        {online===false && <p>O pagamento online está indisponível no momento. <a href={whatsappUrl(contato.telefone)} target="_blank" rel="noopener noreferrer">Fale com a loja</a>.</p>}
        <button className="btn" disabled={pend || !online || (entrega==='entrega' && !escolhido)}>{pend?'Registrando...':online===null?'Verificando pagamento...':pagamento==='pix'?'Registrar e pagar com Pix':'Registrar e pagar com cartão'}</button>
        <p id="finalizar-dados" className="small">Usamos seus dados para registrar e atender o pedido. O Mercado Pago recebe os dados da cobrança. Para entrega, o Melhor Envio recebe o CEP e os itens da cotação. Consulte a <Link href="/privacidade">Política de Privacidade</Link> e os <Link href="/termos">Termos de uso e compra</Link>.</p>
      </form>}
    </section>
    {itens.length>0 && <aside className="box" aria-label="Resumo do pedido"><h2>Seu pedido</h2><ul className="resumo-itens">{itens.map(i=><li key={i.produtoId+i.tamanho+i.cor}><span>{i.qtd}× {i.nome} ({i.tamanho})</span><span>{brl(i.preco*i.qtd)}</span></li>)}</ul>
      <div className="resumo-linha"><span>Subtotal</span><span>{brl(resumo.subtotal)}</span></div>
      {pagamento==='pix' && <div className="resumo-linha"><span>Desconto Pix (5%)</span><span>−{brl(resumo.descontoPix)}</span></div>}
      <div className="resumo-linha"><span>{entrega==='retirada'?'Retirada':'Frete'}</span><span>{entrega==='retirada'?'Grátis':escolhido ? (escolhido.valor===0?'Grátis':brl(escolhido.valor)):'Calcule pelo CEP'}</span></div>
      <div className="resumo-linha"><strong>{entrega==='entrega'&&!escolhido?'Total sem frete':'Total'}</strong><strong>{brl(resumo.total)}</strong></div>
      <p className="small">{freteGratis(resumo.subtotal)?'Seu pedido tem frete econômico grátis.':'Frete econômico grátis em compras acima de R$ 350.'} O limite considera o subtotal das peças antes do desconto Pix.</p>
    </aside>}
  </div>;
}
