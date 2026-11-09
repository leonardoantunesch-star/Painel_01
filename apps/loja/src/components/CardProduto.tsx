import Link from 'next/link';
import { brl } from '@eder/db';

type P = { slug: string; nome: string; categoria: string; preco: number; precoPromo: number | null; imagem: string | null; cores?: string[] };

// Cartão de produto limpo (inspirado nas grifes): só a foto, "Novo" quando for o caso, o nome e o preço.
export function CardProduto({ p, novo }: { p: P; novo?: boolean }) {
  const desconto = p.precoPromo ? Math.round((1 - p.precoPromo / p.preco) * 100) : 0;
  return (
    <Link className="card-p" href={`/produto/${p.slug}`}>
      <div className="img">
        <img src={p.imagem || '/produtos/camiseta.svg'} alt="" width={880} height={1100} loading="lazy" className={!p.imagem || p.imagem.endsWith('.svg') ? 'ilus' : undefined} />
      </div>
      <div className="txt">
        {novo && <span className="novo">Novo</span>}
        <h3>{p.nome}</h3>
        <p className="preco">{p.precoPromo ? <><span className="promo">{brl(p.precoPromo)}</span> <s>{brl(p.preco)}</s><span className="sr"> (em promoção, {desconto}% de desconto)</span></> : brl(p.preco)}</p>
      </div>
    </Link>
  );
}
