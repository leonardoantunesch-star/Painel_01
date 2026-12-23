import { categoriasLoja } from '@/lib/categorias';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { contato, whatsappUrl } from '@/lib/contato';
import { loja, catalogo, vitrine } from '@/lib/dados';
import { Suspense } from 'react';
import { Cookies, PreferenciasCookies } from '@/components/Cookies';
import { IdentificacaoEmpresa } from '@/components/IdentificacaoEmpresa';
import { dadosEmpresa } from '@/lib/empresa';
import { idAnalytics } from '@/lib/medicao';
import { BotaoSacola } from '@/components/Sacola';
import { AntesRodape } from '@/components/AntesRodape';
import { fotoVitrine } from '@/lib/fotos-vitrine';
import { Abertura } from '@/components/Abertura';
import { RolagemSuave } from '@/components/RolagemSuave';
import { Cabecalho } from '@/components/Cabecalho';
import { LogoCompleta, Monograma } from '@/components/Marca';

export const dynamic = 'force-dynamic';
// Barra do navegador no celular em preto, igual ao topo da loja.
export const viewport: Viewport = { themeColor: '#000000' };
export async function generateMetadata(): Promise<Metadata> {
  const l = await loja();
  return { title: { default: `${l.nome}${l.cidade ? ' · ' + l.cidade : ''}`, template: `%s · ${l.nome}` }, description: `Moda masculina da ${l.nome}${l.cidade ? ' em ' + l.cidade : ''}. Consulte a entrega pelo CEP. Frete econômico grátis acima de R$ 350 e 5% OFF no Pix.`, robots: process.env.LOJA_PUBLICADA === '1' ? undefined : { index: false, follow: false } };
}

export default async function Root({ children }: { children: React.ReactNode }) {
  const [l, v] = await Promise.all([loja(), vitrine()]);
  // O menu mostra só as categorias que têm peças à venda (e "Ofertas" quando há promoção).
  const ps = await catalogo().catch(() => []);
  const cats = [...new Set(ps.map((p) => p.categoria))];
  const exemplos = (itens: typeof ps) => itens.slice(0, 3).map(p => ({ nome: p.nome, href: `/produto/${p.slug}`, imagem: fotoVitrine(p.imagem) }));
  const gruposMenu = categoriasLoja.map(g => {
    const itens = ps.filter(p => g.categorias.includes(p.categoria));
    return {
      nome: g.nome, href: `/?c=${encodeURIComponent(g.nome)}`, modelos: exemplos(itens),
      subdivisoes: g.categorias.filter(nome => nome !== g.nome && itens.some(p => p.categoria === nome)).map(nome => ({
        nome, href: `/?c=${encodeURIComponent(nome)}`,
        modelos: exemplos(itens.filter(p => p.categoria === nome)),
      })),
    };
  });
  const temOferta = ps.some((p) => p.precoPromo);
  return (
    <html lang="pt-BR"><body>
      <Abertura />
      <Suspense fallback={null}><RolagemSuave /></Suspense>
      <a className="skip" href="#conteudo">Pular para o conteúdo</a>

      <Suspense fallback={null}><Cabecalho avisos={v.avisos} cats={cats} temOferta={temOferta} gruposMenu={gruposMenu}

        marca={<><LogoCompleta className="logo-g" decorativa /><Monograma className="logo-p" decorativa /><span className="sr">{l.nome}, página inicial</span></>}
        marcaMenu={<LogoCompleta className="logo-menu" titulo={l.nome} />}
        sacola={<BotaoSacola />} /></Suspense>
      <Suspense fallback={null}><Cookies analyticsId={idAnalytics(process.env.GA_MEASUREMENT_ID)} /></Suspense>
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <AntesRodape loja={l} />
      <footer className="ft"><div className="wrap">
        <div className="ft-brand"><LogoCompleta className="logo-ft" titulo={`${l.nome} for man`} /><span>Moda masculina em Itaúna.</span></div>
        <div className="ft-final-links"><Link href="/conta">Minha conta</Link><Link href="/trocas">Trocas e devoluções</Link><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos de uso</Link><Link href="/privacidade/solicitacoes">Direitos sobre seus dados</Link><PreferenciasCookies /><a href={contato.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></div>
        <IdentificacaoEmpresa empresa={dadosEmpresa(l)} />
        <p className="legal-line">© {new Date().getFullYear()} {l.nome}. Todos os direitos reservados. Desenvolvido por <a href="https://nexora13-eight.vercel.app/" target="_blank" rel="noopener noreferrer">ChromaSync ↗</a>.</p>
        {process.env.LOJA_PUBLICADA !== '1' && <aside className="aviso-exemplo" aria-label="Aviso">Loja em montagem: produtos e preços de exemplo.</aside>}
      </div></footer>
    </body></html>
  );
}
