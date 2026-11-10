import { notFound } from 'next/navigation';
import Link from 'next/link';
import { brl } from '@eder/db';
import { produto, fotos } from '@/lib/dados';
import { Comprar } from '@/components/Comprar';
import { fotoVitrine } from '@/lib/fotos-vitrine';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await produto((await params).slug); return { title: p?.nome ?? 'Produto' };
}

export default async function Produto({ params }: { params: Promise<{ slug: string }> }) {
  const p = await produto((await params).slug); if (!p) notFound();
  const preco = p.precoPromo ?? p.preco;
  const fs = await fotos(p.id);
  return (
    <div className="wrap pdp">
      {fs.length ? <div className="galeria">{fs.map((f, i) => <div key={f.id} className="img"><img src={`/img/${f.id}`} alt={`Foto ${i + 1} de ${fs.length}: ${p.nome}`} width={f.largura} height={f.altura} loading={i ? 'lazy' : 'eager'} style={{ width: '100%' }} /></div>)}</div>
        : <div className="img"><img src={fotoVitrine(p.imagem)} alt={p.imagem?.endsWith(".svg") ? `Ilustração da peça ${p.nome}` : `Foto: ${p.nome}`} width={880} height={1100} style={{ width: '100%' }} /></div>}
      <div className="info">
        <p className="small"><Link href="/">Início</Link> / <Link href={`/?c=${encodeURIComponent(p.categoria)}`}>{p.categoria}</Link></p>
        <h1 style={{ fontSize: 'clamp(28px,3.2vw,40px)' }}>{p.nome}</h1>
        <p className="preco" style={{ fontSize: 22 }}>{p.precoPromo ? <><strong className="promo">{brl(p.precoPromo)}</strong> <s>{brl(p.preco)}</s> <span className="selo off" style={{ fontSize: 12, verticalAlign: 'middle' }}>-{Math.round((1 - p.precoPromo / p.preco) * 100)}%</span></> : brl(p.preco)}</p>
        <p style={{ color: 'var(--ink-2)' }}>{p.descricao}</p>
        <Comprar p={{ id: p.id, slug: p.slug, nome: p.nome, preco, cores: p.cores, estoque: p.estoque, imagem: fs[0] ? `/img/${fs[0].id}` : p.imagem || '' }} />
        <p className="small">Comprou pelo site? Você pode desistir em até 7 dias depois de receber. <Link href="/trocas">Trocas e devoluções</Link></p>
      </div>
    </div>
  );
}
