import { categoriasLoja } from '@/lib/categorias';
import { Fragment, type CSSProperties } from 'react';
import Link from 'next/link';
import { catalogo, loja, vitrine } from '@/lib/dados';
import { CardProduto } from '@/components/CardProduto';
import { Carrossel } from '@/components/Carrossel';
import { contato, whatsappUrl } from '@/lib/contato';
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

export default async function Home({ searchParams }: { searchParams: Promise<{ c?: string; q?: string; todas?: string; estilo?: string }> }) {
  const { c, q, todas, estilo } = await searchParams;
  const [ps, l, v] = await Promise.all([catalogo(), loja(), vitrine()]);
  const cats = [...new Set(ps.map((p) => p.categoria))];
  const grupoCategoria = categoriasLoja.find(g => g.nome === c);
  const filtro = c && (grupoCategoria || cats.includes(c) || c === 'Ofertas' || c === 'Novidades') ? c : null;
  const selecaoEstilo = estilo === 'dia-a-dia' ? { titulo: 'Estilo para o dia a dia', categorias: ['Camisetas', 'Bermudas', 'Shorts'] } : estilo === 'para-sair' ? { titulo: 'Pronto para sair', categorias: ['Camisas', 'Polos', 'Calças'] } : null;
  const recentes = [...ps].sort((a, b) => b.id - a.id);
  // Busca: cada palavra precisa aparecer no nome, na categoria ou na cor (sem diferenciar acentos).
  const sem = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const termos = sem(String(q ?? '').slice(0, 60)).split(/\s+/).filter(Boolean);
  const busca = termos.length ? termos.join(' ') : null;
  const lista = busca ? ps.filter((p) => { const t = sem([p.nome, p.categoria, ...p.cores].join(' ')); return termos.every((w) => t.includes(w)); })
    : selecaoEstilo ? ps.filter(p => selecaoEstilo.categorias.includes(p.categoria)) : filtro === 'Ofertas' ? ps.filter((p) => p.precoPromo) : filtro === 'Novidades' ? recentes.slice(0, 12) : filtro ? ps.filter((p) => grupoCategoria ? grupoCategoria.categorias.includes(p.categoria) : p.categoria === filtro) : ps;
  const novos = new Set(recentes.slice(0, 4).map((p) => p.id));
  const destaques = [...ps.filter((p) => p.destaque), ...recentes].filter((p, i, a) => a.indexOf(p) === i).filter((p) => /camis|polo/i.test(p.categoria + ' ' + p.nome)).slice(0, 6);
  const temOferta = ps.some((p) => p.precoPromo);
  const wa = whatsappUrl(l.whatsapp || contato.telefone);

  // Categoria, busca ou "ver todas": página só com a lista, sem a vitrine por cima (como nas lojas de grife).
  const listagem = !!(filtro || busca || todas || selecaoEstilo);
  const tituloLista = busca ? `Busca: ${String(q).slice(0, 60)}` : selecaoEstilo?.titulo ?? filtro ?? 'Todas as peças';

  return (
    <>
      {!listagem && <>
      {/* Capa com três fotos de ponta a ponta e o título no centro. Textos e botões vêm do painel (Loja online). */}
      <section className="capa3" aria-labelledby="h1">
        <div className="capa3-fotos" aria-hidden="true">
          <Foto f={F.capaVermelha} sizes="(max-width: 760px) 100vw, 34vw" prioridade />
          <Foto f={F.capaAzul} sizes="34vw" />
          <Foto f={F.capaCaramelo} sizes="34vw" />
        </div>
        <div className="capa3-txt">
          {/* Cada palavra sobe de trás da linha, uma depois da outra. O espaço fica fora do <span> para o leitor de tela. */}
          <h1 id="h1">{v.capa.titulo.trim().split(/\s+/).map((p, i) => <Fragment key={i}>{i > 0 && ' '}<span className="capa3-palavra" style={{ '--i': i } as CSSProperties}><span>{p}</span></span></Fragment>)}</h1>
          {v.capa.subtitulo && <p>{v.capa.subtitulo}</p>}
          <div className="capa3-links">
            <Link href={v.capa.link1}>{v.capa.botao1}</Link>
            {v.capa.botao2 && <Link href={v.capa.link2}>{v.capa.botao2}</Link>}
          </div>
        </div>
      </section>

{cats.length > 0 && <nav className="cats-sec wrap" aria-label="Comprar por categoria">
        <div className="sec-h"><h2>Estilos</h2></div>
        <Carrossel titulo="Estilos" variante="estilos">{cats.map((k) => {
          const fotos: Record<string, FotoVitrine> = { Camisetas: F.catCamisetas, Camisas: F.catPolos, Polos: F.catPolos, Regatas: F.catRegatas, Moletons: F.catMoletons };
          const f = fotos[k];
          const produto = ps.find((p) => p.categoria === k && p.imagem);
          return <li key={k}><Link href={`/?c=${encodeURIComponent(k)}`}><span className="cat-img">{f ? <Foto f={f} sizes="(max-width: 760px) 75vw, (max-width: 1100px) 38vw, 340px" /> : <img src={(k === 'Manga longa' ? '/produtos/fotos/gola-alta-preta.webp' : produto?.imagem) || '/produtos/camiseta.svg'} alt="" width={880} height={1100} loading="lazy" />}</span><span className="cat-nome">{k}<span aria-hidden="true">↗</span></span></Link></li>;
        })}</Carrossel>
      </nav>}

      <Fileira id="destaques" titulo={v.destaques.titulo} texto={v.destaques.texto} ps={destaques} novos={novos} verTudo="/?todas=1" />


      <section className="editoriais-estilo wrap" aria-label="Inspirações para vestir">
        <Link href="/?estilo=dia-a-dia" prefetch={false} aria-label="Estilo para o dia a dia — ver camisetas, bermudas e shorts">
          <img src="/editorial/dia-a-dia-natural-768.webp" srcSet="/editorial/dia-a-dia-natural-480.webp 480w, /editorial/dia-a-dia-natural-768.webp 768w" sizes="(max-width: 600px) 100vw, 50vw" alt="Modelo com camiseta azul Heel Clothing. Estilo para o dia a dia." width={960} height={1280} loading="lazy" decoding="async" />
        </Link>
        <Link href="/?estilo=para-sair" prefetch={false} aria-label="Pronto para sair — ver camisas, polos e calças">
          <img src="/editorial/pronto-para-sair-natural-768.webp" srcSet="/editorial/pronto-para-sair-natural-480.webp 480w, /editorial/pronto-para-sair-natural-768.webp 768w" sizes="(max-width: 600px) 100vw, 50vw" alt="Modelo com polo laranja. Pronto para sair." width={960} height={1280} loading="lazy" decoding="async" />
        </Link>
      </section>

      <section className="novidades-convite wrap" aria-labelledby="h-novidades-convite">
        <img src="/vitrine/azul-frente-1080.webp" alt="Modelo com camiseta azul da Eder Modas" width={1080} height={1350} loading="lazy" />
        <div className="novidades-convite-caixa">
          <h2 id="h-novidades-convite">Novidades Eder Modas</h2>
          <p>Quer acompanhar as peças que chegam à loja? Fale com nossa equipe pelo WhatsApp e peça para receber as novidades.</p>
          <a className="btn" href={wa + '?text=' + encodeURIComponent('Olá! Quero saber como receber as novidades da Eder Modas pelo WhatsApp.')} target="_blank" rel="noopener noreferrer">Quero receber novidades<span className="sr"> pelo WhatsApp, abre em nova aba</span></a>
        </div>
      </section>
      <section className="sobre-resumo wrap" aria-labelledby="h-sobre-resumo">
        <h2 id="h-sobre-resumo">{v.sobre.titulo}</h2>
        {v.sobre.texto.split(/\n+/).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}
        <details className="sobre-expansivel">
          <summary className="sobre-resumo-link"><span className="sobre-abrir">Ver mais</span><span className="sobre-fechar">Ver menos</span><span className="sr"> sobre a Eder Modas</span></summary>
          <div className="sobre-texto">
            <h3>Do básico às combinações para sair</h3>
            <p>Uma camiseta com jeans, uma camisa com bermuda ou um moletom para os dias mais frescos. Comece pelas peças que você gosta de usar e descubra outras combinações na nossa <Link href="/?todas=1">coleção masculina</Link>.</p>
            <h3>Heel Clothing na Eder Modas</h3>
            <p>Somos revendedores oficiais <a href="https://www.heelclothing.com.br/" target="_blank" rel="noopener noreferrer">Heel Clothing</a>. Confira os modelos disponíveis na loja e acompanhe as <Link href="/?c=Novidades">novidades</Link> da coleção.</p>
            <h3>Quais peças encontro na loja?</h3>
            <p>O catálogo reúne camisas, camisetas, manga longa, moletons e regatas. Na página de cada produto, você encontra as opções disponíveis para escolher tamanho e cor.</p>
            <h3>Como escolher meu tamanho?</h3>
            <p>Confira as informações da peça e, se tiver dúvida sobre medidas ou caimento, <a href={wa} target="_blank" rel="noopener noreferrer">fale com nossa equipe pelo WhatsApp</a> antes de finalizar o pedido.</p>
            <h3>Compre online e receba ou retire em Itaúna</h3>
            <p>Consulte a entrega pelo CEP ou escolha retirar na loja. Para retirada, aguarde a confirmação de que seu pedido está pronto. Veja as <Link href="/entregas">condições de entrega e frete econômico grátis acima de R$ 350</Link>.</p>
            <h3>Pix e cartão</h3>
            <p>As peças têm 5% de desconto no Pix. Você também pode pagar com cartão pelo Mercado Pago e conferir o total antes de concluir. Consulte as <Link href="/pagamentos">formas de pagamento</Link>.</p>
            <h3>Vista sua presença</h3>
            <p>Escolha as peças que combinam com você. A Eder Modas está em Itaúna e também atende pelo site e pelo WhatsApp.</p>
          </div>
        </details>
      </section>
      </>}

      {listagem && <section className={`wrap sec${listagem ? ' lista' : ''}`} id="produtos" aria-labelledby="h-prod">
        {listagem && <nav className="breadcrumb" aria-label="Caminho da página"><Link href="/">Início</Link><span aria-hidden="true">/</span><span>{tituloLista}</span></nav>}
        <div className="sec-h">{listagem ? <h1 id="h-prod" className="titulo-lista">{tituloLista}</h1> : <h2 id="h-prod">Explore a coleção</h2>}<p className="small">{lista.length} {lista.length === 1 ? 'peça' : 'peças'}</p></div>
        {ps.length > 0 && <nav className="chips" aria-label="Filtrar por categoria"><Link href="/?todas=1" aria-current={!filtro && !busca ? 'page' : undefined}>Todas</Link>{cats.map((k) => <Link key={k} href={`/?c=${encodeURIComponent(k)}`} aria-current={filtro === k ? 'page' : undefined}>{k}</Link>)}{temOferta && <Link href="/?c=Ofertas" aria-current={filtro === 'Ofertas' ? 'page' : undefined}>Ofertas</Link>}</nav>}
        {ps.length === 0 ? <p className="vazio">As peças da loja aparecem aqui em breve.</p> : lista.length === 0 ? <p className="vazio">Nenhuma peça encontrada. <Link href="/?todas=1">Ver todas as peças</Link></p> : <><h2 className="sr">Peças</h2><div className="grid-p">{lista.map((p) => <CardProduto key={p.id} p={p} novo={novos.has(p.id)} />)}</div>
        </>}
      </section>}

    </>
  );
}
