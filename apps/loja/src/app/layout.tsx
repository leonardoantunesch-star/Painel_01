import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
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
        <div className="cols">
          <div><LogoCompleta className="logo-ft" titulo={`${l.nome} for man`} /><p className="ft-txt">Moda masculina.</p>{l.cidade && <p>{l.cidade}</p>}{l.whatsapp && <p><a href={`https://wa.me/55${l.whatsapp.replace(/\D/g, '').replace(/^55/, '')}`} target="_blank" rel="noopener">WhatsApp {l.whatsapp}</a></p>}{l.email && <p><a href={`mailto:${l.email}`}>{l.email}</a></p>}{l.instagram && <p>Instagram {l.instagram}</p>}</div>
          <nav aria-label="Ajuda"><h2>Ajuda</h2><ul><li><Link href="/trocas">Trocas e devoluções</Link></li><li><Link href="/privacidade">Privacidade</Link></li><li><Link href="/opiniao">Deixe sua opinião</Link></li><li><Link href="/conta">Minha conta</Link></li></ul></nav>
          <nav aria-label="Loja"><h2>Loja</h2><ul><li><Link href="/#produtos">Todos os produtos</Link></li><li><Link href="/sacola">Sacola</Link></li></ul></nav>
        </div>
        <p className="legal-line">© {new Date().getFullYear()} {l.nome}. Site feito pela Nexora.</p>
      </div></footer>
    </body></html>
  );
}
