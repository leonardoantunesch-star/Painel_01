import Link from 'next/link';
import { catalogo, loja } from '@/lib/dados';
import { CardProduto } from '@/components/CardProduto';
import { Carrossel } from '@/components/Carrossel';
import { Revelar } from '@/components/Revelar';
import { F, srcset, src, type FotoVitrine } from '@/lib/vitrine';

type Prod = Awaited<ReturnType<typeof catalogo>>[number];

function Foto({ f, sizes, className, prioridade }: { f: FotoVitrine; sizes: string; className?: string; prioridade?: boolean }) {
  return <img className={className} src={src(f)} srcSet={srcset(f)} sizes={sizes} width={f.w} height={f.h} alt={f.alt} loading={prioridade ? 'eager' : 'lazy'} decoding="async" fetchPriority={prioridade ? 'high' : undefined} style={f.foco ? { objectPosition: f.foco } : undefined} />;
}

function Fileira({ id, titulo, texto, ps, novos, verTudo, fundo }: { id: string; titulo: string; texto: string; ps: Prod[]; novos: Set<number>; verTudo: string; fundo?: boolean }) {
  if (!ps.length) return null;
  return (
    <section className={`sec fileira${fundo ? ' cinza' : ''}`} id={id} aria-labelledby={`h-${id}`}>
      <div className="wrap sec-h"><div><h2 id={`h-${id}`}>{titulo}</h2>{texto && <p className="sec-txt">{texto}</p>}</div><Link className="ver-tudo" href={verTudo}>Ver tudo<span className="sr">: {titulo}</span></Link></div>
      <div className="wrap"><Carrossel titulo={titulo}>{ps.map((p) => <li key={p.id}><CardProduto p={p} novo={novos.has(p.id)} /></li>)}</Carrossel></div>
    </section>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ c?: string; q?: string; todas?: string }> }) {
  const { c, q, todas } = await searchParams;
  const [ps, l] = await Promise.all([catalogo(), loja()]);
  const cats = [...new Set(ps.map((p) => p.categoria))];
  const filtro = c && (cats.includes(c) || c === 'Ofertas' || c === 'Novidades') ? c : null;
  const recentes = [...ps].sort((a, b) => b.id - a.id);
  // Busca: cada palavra precisa aparecer no nome, na categoria ou na cor (sem diferenciar acentos).
  const sem = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const termos = sem(String(q ?? '').slice(0, 60)).split(/\s+/).filter(Boolean);
  const busca = termos.length ? termos.join(' ') : null;
  const lista = busca ? ps.filter((p) => { const t = sem([p.nome, p.categoria, ...p.cores].join(' ')); return termos.every((w) => t.includes(w)); })
    : filtro === 'Ofertas' ? ps.filter((p) => p.precoPromo) : filtro === 'Novidades' ? recentes.slice(0, 12) : filtro ? ps.filter((p) => p.categoria === filtro) : ps;
  const novos = new Set(recentes.slice(0, 4).map((p) => p.id));
  const destaques = [...ps.filter((p) => p.destaque), ...recentes].filter((p, i, a) => a.indexOf(p) === i).slice(0, 10);
  const temOferta = ps.some((p) => p.precoPromo);
  const pix = !!process.env.MP_ACCESS_TOKEN;
  const wa = l.whatsapp ? `https://wa.me/55${l.whatsapp.replace(/\D/g, '').replace(/^55/, '')}` : null;

  // Categoria, busca ou "ver todas": página só com a lista, sem a vitrine por cima (como nas lojas de grife).
  const listagem = !!(filtro || busca || todas);

  return (
    <>
      <Revelar />
      {!listagem && <>
      <section className="capa3" aria-labelledby="h1">
        <div className="capa3-fotos">
          <div className="capa3-cel"><Foto f={F.capaVermelha} sizes="(max-width: 760px) 100vw, 34vw" prioridade /></div>
          <div className="capa3-cel so-grande"><Foto f={F.capaAzul} sizes="34vw" prioridade /></div>
          <div className="capa3-cel so-grande"><Foto f={F.capaCaramelo} sizes="34vw" prioridade /></div>
        </div>
        <div className="capa3-txt">
          <h1 id="h1">Roupa boa para o seu dia a dia</h1>
          <p>Camisetas, regatas, manga longa e moletons{l.cidade ? ` da ${l.nome}, em ${l.cidade}` : ''}. Escolha aqui e combine a entrega pelo WhatsApp.</p>
          <div className="capa3-links">
            <Link href="/?c=Novidades">Ver novidades</Link>
            <Link href="/?c=Camisetas">Comprar camisetas</Link>
          </div>
        </div>
      </section>

      <nav className="cats-sec wrap" aria-label="Comprar por categoria">
        <ul className="cats">{[['Camisetas', F.catCamisetas], ['Regatas', F.catRegatas], ['Manga longa', F.catMangaLonga], ['Moletons', F.catMoletons]].filter(([k]) => cats.includes(k as string)).map(([k, f]) => (
          <li key={k as string}><Link href={`/?c=${encodeURIComponent(k as string)}`}><span className="cat-img"><Foto f={f as FotoVitrine} sizes="(max-width: 760px) 50vw, 25vw" /></span><span className="cat-nome">{k as string}</span></Link></li>
        ))}</ul>
      </nav>

      <Fileira id="destaques" titulo="Destaques" texto="" ps={destaques} novos={novos} verTudo="/?todas=1" />


      <section className="loja-sec" aria-labelledby="h-loja">
        <div className="loja-foto" data-revela><Foto f={F.lojaAreia} sizes="(max-width: 900px) 100vw, 50vw" /></div>
        <div className="loja-txt">
          <h2 id="h-loja">A loja que você já conhece, agora também no site</h2>
          <p>Viu uma peça aqui e quer provar antes? Passe na {l.nome}{l.cidade ? ` em ${l.cidade}` : ''} ou chame a gente no WhatsApp para separar o seu tamanho.</p>
          <div className="row" style={{ marginTop: 28 }}>
            {wa ? <a className="btn claro" href={wa} target="_blank" rel="noopener">Separar meu tamanho<span className="sr"> no WhatsApp (abre em nova aba)</span></a> : <Link className="btn claro" href="/?todas=1">Ver as peças</Link>}
          </div>
        </div>
      </section>
      </>}

      <section className={`wrap sec${listagem ? ' lista' : ''}`} id="produtos" aria-labelledby="h-prod">
        {listagem && <h1 className="sr">{busca ? `Busca: ${String(q).slice(0, 60)}` : filtro ?? 'Todas as peças'}</h1>}
        <div className="sec-h"><h2 id="h-prod" className={listagem ? 'titulo-lista' : undefined}>{busca ? `Busca: ${String(q).slice(0, 60)}` : filtro ?? 'Todas as peças'}</h2><p className="small">{lista.length} {lista.length === 1 ? 'peça' : 'peças'}</p></div>
        {ps.length > 0 && <nav className="chips" aria-label="Filtrar por categoria"><Link href="/?todas=1" aria-current={!filtro && !busca ? 'page' : undefined}>Todas</Link>{cats.map((k) => <Link key={k} href={`/?c=${encodeURIComponent(k)}`} aria-current={filtro === k ? 'page' : undefined}>{k}</Link>)}{temOferta && <Link href="/?c=Ofertas" aria-current={filtro === 'Ofertas' ? 'page' : undefined}>Ofertas</Link>}</nav>}
        {ps.length === 0 ? <p className="vazio">As peças da loja aparecem aqui em breve.</p> : lista.length === 0 ? <p className="vazio">Nenhuma peça encontrada. <Link href="/?todas=1">Ver todas as peças</Link></p> : <><div className="grid-p">{(listagem ? lista : lista.slice(0, 12)).map((p) => <CardProduto key={p.id} p={p} novo={novos.has(p.id)} />)}</div>
          {!listagem && lista.length > 12 && <p className="mais"><Link className="btn line" href="/?todas=1">Ver todas as {lista.length} peças</Link></p>}</>}
      </section>

      <section className="vantagens" aria-labelledby="h-vant">
        <h2 id="h-vant" className="sr">Como comprar</h2>
        <ul className="wrap vant-faixa">
          <li><strong>{pix ? 'Pix ou WhatsApp' : 'Pagamento combinado'}</strong><span>{pix ? 'O Pix confirma na hora.' : 'A equipe chama você no WhatsApp.'}</span></li>
          <li><strong>Retire ou receba</strong><span>Você escolhe ao finalizar.</span></li>
          <li><strong>7 dias para desistir</strong><span><Link href="/trocas">Trocas e devoluções</Link></span></li>
        </ul>
      </section>
    </>
  );
}
