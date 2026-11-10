'use client';
import Link from 'next/link';
import { resumoCompra } from '@/lib/precos';
import { useSacola, mudarQtd, brl } from '@/lib/sacola';

export default function Sacola() {
  const itens = useSacola();
  const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
  return (
    <div className="wrap cart">
      <section aria-labelledby="h-sac"><h1 id="h-sac" style={{ fontSize: 'clamp(30px,4vw,44px)', marginBottom: 12 }}>Sacola</h1>
        {itens.length === 0 ? <div className="vazio-bloco"><p>Sua sacola está vazia.</p><Link className="btn" href="/?todas=1">Ver as peças</Link></div> :
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{itens.map((i) => (
            <li key={i.produtoId + i.tamanho + i.cor} className="cart-item">
              <img src={i.imagem} alt="" width={96} height={80} />
              <div><Link href={`/produto/${i.slug}`}><strong>{i.nome}</strong></Link><p className="small">Tamanho {i.tamanho}{i.cor ? ` · ${i.cor}` : ''}</p>
                <div className="row" style={{ marginTop: 6 }}><div className="qtd" role="group" aria-label={`Quantidade de ${i.nome}`}><button type="button" onClick={() => mudarQtd(i, i.qtd - 1)} aria-label="Diminuir">−</button><span aria-live="polite">{i.qtd}</span><button type="button" onClick={() => mudarQtd(i, i.qtd + 1)} aria-label="Aumentar">+</button></div>
                  <button className="link-btn" type="button" onClick={() => mudarQtd(i, 0)}>Remover</button></div></div>
              <p className="preco">{brl(i.preco * i.qtd)}</p>
            </li>))}</ul>}
      </section>
      {itens.length > 0 && <aside className="box" aria-labelledby="h-res"><h2 id="h-res" style={{ fontSize: 30, marginBottom: 12 }}>Resumo</h2>
        <p className="row" style={{ justifyContent: 'space-between' }}><span>Subtotal</span><strong className="preco">{brl(total)}</strong></p>
        <p className="small" style={{ margin: '8px 0 18px' }}>Calcule o frete por CEP ao finalizar. Frete econômico grátis acima de R$ 350 em peças. Retirada gratuita em Itaúna.</p>
        <p className="preco-pix">No Pix: <strong>{brl(resumoCompra(itens, 'pix').total)}</strong> · 5% OFF nas peças</p>
        <Link className="btn" href="/finalizar" style={{ width: '100%' }}>Finalizar pedido</Link></aside>}
    </div>
  );
}
