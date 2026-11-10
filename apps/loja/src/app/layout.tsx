import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { contato, whatsappUrl } from '@/lib/contato';
import { loja, catalogo } from '@/lib/dados';
import { Suspense } from 'react';
import { BotaoSacola } from '@/components/Sacola';
import { Cabecalho } from '@/components/Cabecalho';
import { LogoCompleta, Monograma } from '@/components/Marca';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const l = await loja();
  return { title: { default: `${l.nome}${l.cidade ? ' · ' + l.cidade : ''}`, template: `%s · ${l.nome}` }, description: `Moda masculina da ${l.nome}${l.cidade ? ' em ' + l.cidade : ''}. Compre pelo site e combine a entrega pelo WhatsApp.`, robots: process.env.LOJA_PUBLICADA === '1' ? undefined : { index: false, follow: false } };
}

export default async function Root({ children }: { children: React.ReactNode }) {
  const l = await loja();
  // O menu mostra só as categorias que têm peças à venda (e "Ofertas" quando há promoção).
  const ps = await catalogo().catch(() => []);
  const cats = [...new Set(ps.map((p) => p.categoria))];
  const temOferta = ps.some((p) => p.precoPromo);
  return (
    <html lang="pt-BR"><body>
      <a className="skip" href="#conteudo">Pular para o conteúdo</a>
      {process.env.LOJA_PUBLICADA !== '1' && <aside className="aviso-exemplo" aria-label="Aviso">Loja em montagem: produtos e preços de exemplo.</aside>}
      <Suspense fallback={null}><Cabecalho cats={cats} temOferta={temOferta}
        avisos={['Compre pelo site e combine a entrega pelo WhatsApp', l.cidade ? `Retire na loja em ${l.cidade}` : 'Retire na loja ou receba em casa', '7 dias para desistir da compra feita pelo site']}
        marca={<><LogoCompleta className="logo-g" decorativa /><Monograma className="logo-p" decorativa /><span className="sr">{l.nome}, página inicial</span></>}
        marcaMenu={<LogoCompleta className="logo-menu" titulo={l.nome} />}
        sacola={<BotaoSacola />} /></Suspense>
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <footer className="ft"><div className="wrap">
        <div className="ft-brand"><LogoCompleta className="logo-ft" titulo={`${l.nome} for man`} /><span>Moda masculina em Itaúna.</span></div>
        <div className="cols">
          <section aria-labelledby="ft-contato"><h2 id="ft-contato">Contato</h2>
            <p><a href={whatsappUrl(l.whatsapp || contato.telefone)} target="_blank" rel="noopener noreferrer">WhatsApp: {l.whatsapp || contato.telefoneExibicao}</a></p>
            {l.email && <p><a href={`mailto:${l.email}`}>{l.email}</a></p>}
            <dl className="horarios"><div><dt>Segunda a sexta</dt><dd>9h às 18h</dd></div><div><dt>Sábado</dt><dd>9h às 13h</dd></div><div><dt>Domingo</dt><dd>Fechado</dd></div></dl>
            <p className="small">Em feriados, confirme pelo WhatsApp.</p>
          </section>
          <section aria-labelledby="ft-loja"><h2 id="ft-loja">Nossa loja</h2><address>Rua Antônio de Matos<br />Centro · Itaúna, MG<br />CEP 35680-030</address><p><a href={contato.mapa} target="_blank" rel="noopener noreferrer">Como chegar ↗</a></p>{l.instagram && <p>Instagram {l.instagram}</p>}</section>
          <nav aria-label="Serviços"><h2>Serviços</h2><ul><li><Link href="/conta">Minha conta</Link></li><li><Link href="/sacola">Sacola</Link></li><li><Link href="/trocas">Trocas e devoluções</Link></li></ul></nav>
          <nav aria-label="Sobre a loja"><h2>Sobre a loja</h2><ul><li><Link href="/?todas=1">Coleção completa</Link></li><li><Link href="/privacidade">Privacidade</Link></li><li><Link href="/opiniao">Deixe sua opinião</Link></li></ul></nav>
        </div>
        <p className="legal-line">© {new Date().getFullYear()} {l.nome}. Site feito pela Nexora.</p>
      </div></footer>
    </body></html>
  );
}
