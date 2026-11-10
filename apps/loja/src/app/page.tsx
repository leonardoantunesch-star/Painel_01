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
  const tituloLista = busca ? `Busca: ${String(q).slice(0, 60)}` : filtro ?? 'Todas as peças';

  return (
    <>
      <Revelar />
      {!listagem && <>
      <section className="editorial" aria-labelledby="h1">
        <div className="editorial-copy">
          <span className="eyebrow">Eder Modas · Itaúna, MG</span>
          <h1 id="h1">Seu estilo.<br />Todos os dias.</h1>
          <p>Da camiseta de todo dia à peça para sair. Encontre a sua próxima escolha na Eder Modas.</p>
          <div className="editorial-actions">
            <Link className="btn" href="/?todas=1">Explorar a coleção <span aria-hidden="true">↗</span></Link>
            <Link className="editorial-link" href="/?c=Novidades">Ver novidades <span aria-hidden="true">→</span></Link>
          </div>
          <span className="editorial-note">Moda masculina. Atendimento de perto.</span>
        </div>
        <div className="editorial-photo"><Foto f={F.capaCaramelo} sizes="(max-width: 760px) 100vw, 54vw" prioridade /><span className="photo-caption">EDER MODAS / FOR MAN</span></div>
      </section>

      <div className="service-strip"><div className="wrap"><span>Escolha pelo site</span><span>Retire na loja</span><span>Combine pelo WhatsApp</span></div></div>

      {cats.length > 0 && <nav className="cats-sec wrap" aria-label="Comprar por categoria">
        <div className="sec-h"><div><span className="eyebrow">Do seu jeito</span><h2>Encontre o que combina com você</h2></div><Link className="ver-tudo" href="/?todas=1">Ver coleção ↗</Link></div>
        <ul className="cats">{cats.map((k) => {
          const fotos: Record<string, FotoVitrine> = { Camisetas: F.catCamisetas, Regatas: F.catRegatas, 'Manga longa': F.catMangaLonga, Moletons: F.catMoletons };
          const f = fotos[k];
          const produto = ps.find((p) => p.categoria === k && p.imagem);
          return <li key={k}><Link href={`/?c=${encodeURIComponent(k)}`}><span className="cat-img">{f ? <Foto f={f} sizes="(max-width: 760px) 50vw, 25vw" /> : <img src={produto?.imagem || '/produtos/camiseta.svg'} alt={k} width={880} height={1100} loading="lazy" />}</span><span className="cat-nome">{k}<span aria-hidden="true">↗</span></span></Link></li>;
        })}</ul>
      </nav>}

      <Fileira id="destaques" titulo="Em destaque" texto="Uma seleção para começar." ps={destaques} novos={novos} verTudo="/?todas=1" />


      <section className="loja-sec" aria-labelledby="h-loja">
        <div className="loja-foto"><Foto f={F.lojaAreia} sizes="(max-width: 900px) 100vw, 50vw" /></div>
        <div className="loja-txt">
          <span className="eyebrow">Em Itaúna, perto de você</span><h2 id="h-loja">Escolha online.<br />Experimente na loja.</h2>
          <p>Viu uma peça aqui e quer provar antes? Passe na {l.nome}{l.cidade ? ` em ${l.cidade}` : ''} ou chame a gente no WhatsApp para separar o seu tamanho.</p>
          <div className="row" style={{ marginTop: 28 }}>
            {wa ? <a className="btn claro" href={wa} target="_blank" rel="noopener">Separar meu tamanho<span className="sr"> no WhatsApp (abre em nova aba)</span></a> : <Link className="btn claro" href="/?todas=1">Ver as peças</Link>}
          </div>
        </div>
      </section>
      </>}

      <section className={`wrap sec${listagem ? ' lista' : ''}`} id="produtos" aria-labelledby="h-prod">
        {listagem && <nav className="breadcrumb" aria-label="Caminho da página"><Link href="/">Início</Link><span aria-hidden="true">/</span><span>{tituloLista}</span></nav>}
        <div className="sec-h">{listagem ? <h1 id="h-prod" className="titulo-lista">{tituloLista}</h1> : <h2 id="h-prod">Explore a coleção</h2>}<p className="small">{lista.length} {lista.length === 1 ? 'peça' : 'peças'}</p></div>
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
