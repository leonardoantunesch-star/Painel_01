import Link from 'next/link';
import { brl } from '@eder/db';

type P = { slug: string; nome: string; categoria: string; preco: number; precoPromo: number | null; imagem: string | null; cores?: string[] };

// Cartão de produto no estilo da vitrine: foto em fundo cinza, selos pequenos, cor, nome e preço.
export function CardProduto({ p, novo }: { p: P; novo?: boolean }) {
  const desconto = p.precoPromo ? Math.round((1 - p.precoPromo / p.preco) * 100) : 0;
  return (
    <Link className="card-p" href={`/produto/${p.slug}`}>
      <div className="img">
        <img src={p.imagem || '/produtos/camiseta.svg'} alt="" width={480} height={600} loading="lazy" className={!p.imagem || p.imagem.endsWith('.svg') ? 'ilus' : undefined} />
        {(desconto > 0 || novo) && <span className="selos">{desconto > 0 && <span className="selo off">-{desconto}%</span>}{novo && <span className="selo">Novo</span>}</span>}
      </div>
      <div className="txt">
        <span className="cat">{p.cores?.[0] ?? p.categoria}</span>
        <h3>{p.nome}</h3>
        <p className="preco">{p.precoPromo ? <><strong className="promo">{brl(p.precoPromo)}</strong> <s>{brl(p.preco)}</s><span className="sr"> (em promoção, {desconto}% de desconto)</span></> : brl(p.preco)}</p>
      </div>
    </Link>
  );
}
