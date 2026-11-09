import Link from 'next/link';
import { catalogo, maisVendidos, loja } from '@/lib/dados';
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
      <div className="wrap sec-h"><div><h2 id={`h-${id}`}>{titulo}</h2><p className="sec-txt">{texto}</p></div><Link className="ver-tudo" href={verTudo}>Ver tudo<span className="sr">: {titulo}</span></Link></div>
      <div className="wrap"><Carrossel titulo={titulo}>{ps.map((p) => <li key={p.id}><CardProduto p={p} novo={novos.has(p.id)} /></li>)}</Carrossel></div>
    </section>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ c?: string; q?: string; todas?: string }> }) {
  const { c, q, todas } = await searchParams;
  const [ps, vendidos, l] = await Promise.all([catalogo(), maisVendidos(10), loja()]);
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
  const porId = new Map(ps.map((p) => [p.id, p]));
  const destaques = [...ps.filter((p) => p.destaque), ...recentes].filter((p, i, a) => a.indexOf(p) === i).slice(0, 10);
  let topo = vendidos.map((id) => porId.get(id)).filter((p): p is Prod => !!p).slice(0, 10);
  if (topo.length < 4) topo = [...topo, ...recentes.filter((p) => !topo.includes(p))].slice(0, 10);
  const temOferta = ps.some((p) => p.precoPromo);
  const temCamiseta = cats.includes('Camisetas');
  const pix = !!process.env.MP_ACCESS_TOKEN;
  const wa = l.whatsapp ? `https://wa.me/55${l.whatsapp.replace(/\D/g, '').replace(/^55/, '')}` : null;

  return (
    <>
      <Revelar />
      <section className="capa3" aria-labelledby="h1">
        <div className="capa3-fotos">
          <div className="capa3-cel"><Foto f={F.capaVermelha} sizes="(max-width: 760px) 100vw, 34vw" prioridade /></div>
          <div className="capa3-cel so-grande"><Foto f={F.capaAzul} sizes="34vw" prioridade /></div>
          <div className="capa3-cel so-grande"><Foto f={F.capaCaramelo} sizes="34vw" prioridade /></div>
        </div>
        <div className="capa3-txt">
          <h1 id="h1">Roupa boa para o seu dia a dia</h1>
          <p>Camisetas, regatas, polos e manga longa{l.cidade ? ` da ${l.nome}, em ${l.cidade}` : ''}. Escolha aqui e combine a entrega pelo WhatsApp.</p>
          <div className="row">
            <Link className="btn claro" href="#destaques">Ver as peças</Link>
            {wa && <a className="btn contorno" href={wa} target="_blank" rel="noopener">Falar no WhatsApp<span className="sr"> (abre em nova aba)</span></a>}
          </div>
        </div>
      </section>

      <nav className="cats-sec wrap" aria-label="Comprar por categoria">
        <ul className="cats">{[['Camisetas', F.catCamisetas], ['Regatas', F.catRegatas], ['Polos', F.catPolos], ['Manga longa', F.catMangaLonga]].filter(([k]) => cats.includes(k as string)).map(([k, f]) => (
          <li key={k as string}><Link href={`/?c=${encodeURIComponent(k as string)}#produtos`}><Foto f={f as FotoVitrine} sizes="(max-width: 760px) 50vw, 25vw" /><span>{k as string}</span></Link></li>
        ))}</ul>
      </nav>

      <Fileira id="destaques" titulo="Destaques" texto="As peças que acabaram de chegar e as que a gente mais indica." ps={destaques} novos={novos} verTudo="/#produtos" />

      <section className="mosaico-sec cinza" aria-labelledby="h-mosaico">
        <div className="wrap mosaico">
          <div className="mos-txt" data-revela>
            <h2 id="h-mosaico">Camisetas que vão do campo à cidade</h2>
            <p>Cores lisas e estampas discretas, que combinam com bermuda, jeans ou calça clara.</p>
            <Link className="btn" href={temCamiseta ? '/?c=Camisetas#produtos' : '/#produtos'}>{temCamiseta ? 'Ver camisetas' : 'Ver as peças'}</Link>
          </div>
          <figure className="m1" data-revela><Foto f={F.azulFrente} sizes="(max-width: 900px) 100vw, 38vw" /></figure>
          <figure className="m2" data-revela><Foto f={F.rosaLado} sizes="(max-width: 900px) 50vw, 26vw" /></figure>
          <figure className="m3" data-revela><Foto f={F.preta} sizes="(max-width: 900px) 50vw, 26vw" /></figure>
          <figure className="m4" data-revela><Foto f={F.claraCorpo} sizes="(max-width: 900px) 100vw, 30vw" /></figure>
        </div>
      </section>

      <section className="loja-sec" aria-labelledby="h-loja">
        <div className="loja-foto" data-revela><Foto f={F.lojaAreia} sizes="(max-width: 900px) 100vw, 50vw" /></div>
        <div className="loja-txt">
          <h2 id="h-loja">A loja que você já conhece, agora também no site</h2>
          <p>Viu uma peça aqui e quer provar antes? Passe na {l.nome}{l.cidade ? ` em ${l.cidade}` : ''} ou chame a gente no WhatsApp para separar o seu tamanho.</p>
          <div className="row" style={{ marginTop: 28 }}>
            {wa ? <a className="btn claro" href={wa} target="_blank" rel="noopener">Separar meu tamanho<span className="sr"> no WhatsApp (abre em nova aba)</span></a> : <Link className="btn claro" href="/#produtos">Ver as peças</Link>}
          </div>
          <figure className="loja-mini" data-revela><Foto f={F.verdeVitrine} sizes="(max-width: 900px) 40vw, 16vw" /></figure>
        </div>
      </section>

      <Fileira id="mais-vendidos" titulo="Mais vendidos" texto="O que mais saiu nos últimos 90 dias." ps={topo} novos={novos} verTudo="/#produtos" />


      <section className="wrap sec" id="produtos" aria-labelledby="h-prod">
        <div className="sec-h"><h2 id="h-prod">{busca ? `Busca: ${String(q).slice(0, 60)}` : filtro ?? 'Todas as peças'}</h2><p className="small">{lista.length} {lista.length === 1 ? 'peça' : 'peças'}</p></div>
        {ps.length > 0 && <nav className="chips" aria-label="Filtrar por categoria"><Link href="/#produtos" aria-current={!filtro && !busca ? 'page' : undefined}>Todas</Link>{cats.map((k) => <Link key={k} href={`/?c=${encodeURIComponent(k)}#produtos`} aria-current={filtro === k ? 'page' : undefined}>{k}</Link>)}{temOferta && <Link href="/?c=Ofertas#produtos" aria-current={filtro === 'Ofertas' ? 'page' : undefined}>Ofertas</Link>}</nav>}
        {ps.length === 0 ? <p className="vazio">As peças da loja aparecem aqui em breve.</p> : lista.length === 0 ? <p className="vazio">Nenhuma peça encontrada. <Link href="/#produtos">Ver todas as peças</Link></p> : <><div className="grid-p">{(filtro || busca || todas ? lista : lista.slice(0, 12)).map((p) => <CardProduto key={p.id} p={p} novo={novos.has(p.id)} />)}</div>
          {!filtro && !busca && !todas && lista.length > 12 && <p className="mais"><Link className="btn line" href="/?todas=1#produtos">Ver todas as {lista.length} peças</Link></p>}</>}
      </section>

      <section className="vantagens cinza" aria-labelledby="h-vant">
        <div className="wrap vant-grid">
          <h2 id="h-vant">Comprar aqui é simples</h2>
          <div className="vant v1"><strong>{pix ? 'Pague com Pix ou pelo WhatsApp' : 'O pagamento a gente combina com você'}</strong><span>{pix ? 'O Pix confirma na hora. Se preferir, fechamos tudo pelo WhatsApp.' : 'Depois do pedido, a equipe chama você no WhatsApp para fechar o pagamento.'}</span></div>
          <div className="vant v2"><strong>Retire na loja ou receba em casa</strong><span>Você escolhe na hora de finalizar.</span></div>
          <div className="vant v3"><strong>7 dias para desistir</strong><span>Comprou pelo site e não gostou? Você pode desistir em até 7 dias depois de receber. <Link href="/trocas">Como funcionam as trocas</Link></span></div>
        </div>
      </section>
    </>
  );
}
