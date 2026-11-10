import Link from 'next/link';
import { Preco } from './Preco';
import { fotoVitrine } from '@/lib/fotos-vitrine';

type P = { slug: string; nome: string; categoria: string; preco: number; precoPromo: number | null; imagem: string | null; cores?: string[] };

// Cartão de produto limpo (inspirado nas grifes): só a foto, "Novo" quando for o caso, o nome e o preço.
export function CardProduto({ p, novo }: { p: P; novo?: boolean }) {
  const imagem = fotoVitrine(p.imagem);
  const desconto = p.precoPromo ? Math.round((1 - p.precoPromo / p.preco) * 100) : 0;
  return (
    <Link className="card-p" href={`/produto/${p.slug}`}>
      <div className="img">
        {(novo || desconto > 0) && <div className="selos">{desconto > 0 ? <span className="selo off">−{desconto}%</span> : <span className="selo">Novo</span>}</div>}
        <img src={imagem} srcSet={imagem.startsWith('/vitrine/') ? `${imagem.replace('-1080.webp', '-640.webp')} 640w, ${imagem} 1080w` : undefined} sizes="(max-width: 760px) 50vw, 300px" alt="" width={880} height={1100} loading="lazy" decoding="async" className={!p.imagem || p.imagem.endsWith('.svg') ? 'ilus' : undefined} />
      </div>
      <div className="txt">
        <span className="cat">{p.categoria}</span>
        <h3>{p.nome}</h3>
        <Preco valor={p.precoPromo ?? p.preco} anterior={p.precoPromo ? p.preco : null} />
      </div>
    </Link>
  );
}
