import Link from 'next/link';
import { contato, whatsappUrl } from '@/lib/contato';
import { MovimentoInstitucional } from '@/components/MovimentoInstitucional';
import './institucional.css';
export const metadata = { title: 'Sobre a Eder Modas', description: 'Conheça a Eder Modas, loja de moda masculina em Itaúna, e nossa seleção Heel Clothing.' };
function Foto({ nome, alt, landscape = false, eager = false }: { nome: string; alt: string; landscape?: boolean; eager?: boolean }) {
  return <img src={`/institucional/${nome}-960.webp`} srcSet={`/institucional/${nome}-480.webp 480w, /institucional/${nome}-960.webp 960w`} sizes="(max-width: 760px) 100vw, 50vw" width={960} height={landscape ? 720 : 1280} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined} />;
}
export default function Sobre() {
  return <MovimentoInstitucional>
    <section className="inst-hero" aria-labelledby="inst-titulo">
      <div className="inst-hero-copy" data-reveal><span className="inst-kicker">EDER MODAS · ITAÚNA, MG</span><h1 id="inst-titulo">VISTA SUA<br />PRESENÇA.</h1><p>Moda masculina. Escolhas que acompanham você.</p><a className="inst-link" href="#a-eder">Conheça a Eder Modas <span aria-hidden="true">↓</span></a></div>
      <div className="inst-photo"><Foto nome="colecao" alt="Camisetas Heel Clothing branca, preta e vermelha fotografadas juntas" eager /></div>
    </section>
    <nav className="inst-nav" aria-label="Nesta página"><a href="#a-eder">A Eder Modas</a><a href="#heel-clothing">Heel Clothing</a><a href="#detalhes">De perto</a><a href="#visite">Visite e fale com a gente</a></nav>
    <section className="inst-intro inst-wrap" id="a-eder" data-reveal><span className="inst-kicker">QUEM SOMOS</span><div><h2>Do seu jeito.<br />Perto de você.</h2><p>A Eder Modas é uma loja de moda masculina em Itaúna, Minas Gerais. Reunimos peças para você escolher o que combina com sua rotina, do dia a dia aos momentos de sair.</p><p>Você pode conhecer a seleção online e falar com nossa equipe para tirar dúvidas sobre as peças e os tamanhos disponíveis.</p><Link className="inst-link" href="/?todas=1">Explore a coleção <span aria-hidden="true">↗</span></Link></div></section>
    <section className="inst-split inst-wrap" id="heel-clothing">
      <div className="inst-photo" data-reveal><Foto nome="trio" alt="Três camisetas Heel Clothing dobradas em azul-claro, branco e mostarda sobre fundo cinza" /></div>
      <div className="inst-copy" data-reveal><span className="inst-kicker">NA NOSSA SELEÇÃO</span><h2>Heel Clothing.<br />Na Eder Modas.</h2><p>Somos revendedores oficiais Heel Clothing. Conheça as cores, estampas e modelos disponíveis na loja.</p><p>Nas fotos, uma aproximação das peças: golas, estampas e detalhes que ajudam a escolher sua próxima combinação.</p><Link className="inst-link" href="/?c=Camisetas">Ver camisetas <span aria-hidden="true">↗</span></Link><a className="inst-link" href="https://www.heelclothing.com.br/" target="_blank" rel="noopener noreferrer">Conheça a marca <span className="sr">(abre em nova aba)</span><span aria-hidden="true">↗</span></a></div>
    </section>
    <section className="inst-detalhes inst-wrap" id="detalhes"><div className="inst-section-head" data-reveal><span className="inst-kicker">UM OLHAR MAIS PRÓXIMO</span><h2>Os detalhes<br />também vestem.</h2></div><div className="inst-cards">
      <Link href="/?c=Camisetas" className="inst-card" data-reveal><div className="inst-photo"><Foto nome="detalhe" alt="Detalhe da gola e da inscrição Alternative Heel em camiseta off-white" landscape /></div><span className="inst-kicker">CAMISETAS</span><h3>Textura. Cor. Presença.</h3><span className="inst-link">Conheça os modelos <span aria-hidden="true">↗</span></span></Link>
      <a href={whatsappUrl(contato.telefone)} target="_blank" rel="noopener noreferrer" className="inst-card" data-reveal><div className="inst-photo"><Foto nome="combinacao" alt="Camisetas preta e vermelha com colar preto formando uma combinação" /></div><span className="inst-kicker">INSPIRAÇÃO PARA COMBINAR</span><h3>O seu toque final.</h3><span className="inst-link">Consulte as peças da foto <span className="sr">pelo WhatsApp (abre em nova aba)</span><span aria-hidden="true">↗</span></span></a>
    </div></section>
    <section className="inst-contato" id="visite"><div className="inst-wrap" data-reveal><span className="inst-kicker">ONLINE E EM ITAÚNA</span><h2>A conversa começa aqui.</h2><p>Fale com a equipe, consulte a entrega para o seu CEP ou combine a retirada na loja.</p><div className="inst-contato-links"><a className="inst-link" href={whatsappUrl(contato.telefone)} target="_blank" rel="noopener noreferrer">WhatsApp {contato.telefoneExibicao}<span className="sr"> (abre em nova aba)</span> ↗</a><a className="inst-link" href={contato.mapa} target="_blank" rel="noopener noreferrer">Como chegar<span className="sr"> (abre o mapa em nova aba)</span> ↗</a><a className="inst-link" href={contato.instagram} target="_blank" rel="noopener noreferrer">Instagram<span className="sr"> (abre em nova aba)</span> ↗</a><Link className="inst-link" href="/entregas">Entregas e retirada ↗</Link></div></div></section>
  </MovimentoInstitucional>;
}
