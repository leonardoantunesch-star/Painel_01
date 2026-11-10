import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { contato, whatsappUrl } from '@/lib/contato';
import { loja, catalogo } from '@/lib/dados';
import { Suspense } from 'react';
import { BotaoSacola } from '@/components/Sacola';
import { AntesRodape } from '@/components/AntesRodape';
import { Cabecalho } from '@/components/Cabecalho';
import { LogoCompleta, Monograma } from '@/components/Marca';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const l = await loja();
  return { title: { default: `${l.nome}${l.cidade ? ' · ' + l.cidade : ''}`, template: `%s · ${l.nome}` }, description: `Moda masculina da ${l.nome}${l.cidade ? ' em ' + l.cidade : ''}. Entrega para todo o Brasil, frete grátis acima de R$ 350 e 5% OFF no Pix.`, robots: process.env.LOJA_PUBLICADA === '1' ? undefined : { index: false, follow: false } };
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
        avisos={['Entrega para todo o Brasil · Frete grátis acima de R$ 350', '5% OFF no Pix · Cartão pelo Mercado Pago', 'Compre online ou retire na loja em Itaúna']}
        marca={<><LogoCompleta className="logo-g" decorativa /><Monograma className="logo-p" decorativa /><span className="sr">{l.nome}, página inicial</span></>}
        marcaMenu={<LogoCompleta className="logo-menu" titulo={l.nome} />}
        sacola={<BotaoSacola />} /></Suspense>
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <AntesRodape loja={l} />
      <footer className="ft"><div className="wrap">
        <div className="ft-brand"><LogoCompleta className="logo-ft" titulo={`${l.nome} for man`} /><span>Moda masculina em Itaúna.</span></div>
        <div className="ft-final-links"><Link href="/conta">Minha conta</Link><Link href="/trocas">Trocas e devoluções</Link><Link href="/privacidade">Privacidade</Link><a href={contato.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></div>
        <p className="legal-line">© {new Date().getFullYear()} {l.nome}. Todos os direitos reservados. Desenvolvido por <a href="https://nexora13-eight.vercel.app/" target="_blank" rel="noopener noreferrer">Nexora ↗</a>.</p>
      </div></footer>
    </body></html>
  );
}
