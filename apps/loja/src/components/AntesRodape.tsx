import Link from 'next/link';
import { ConexaoSegura } from './ConexaoSegura';
import { FormasRodape } from './FormasRodape';
import { contato, whatsappUrl } from '@/lib/contato';
import type { Loja } from '@/lib/dados';
export function AntesRodape({ loja: l }: { loja: Loja }) {
  return <section className="pre-rodape" aria-label="Informações e atendimento">
    <div className="pre-colunas">
      <article className="pre-editorial"><h2>Promoção</h2><Link href="/?c=Ofertas"><img src="/editorial/camisas-dobradas-480.webp" srcSet="/editorial/camisas-dobradas-480.webp 480w, /editorial/camisas-dobradas-960.webp 960w" sizes="(max-width: 600px) 90vw, 240px" alt="Três camisetas dobradas nas cores azul, off-white e preta" width={960} height={540} loading="lazy" decoding="async" /><p>Encontre as peças em oferta.</p></Link><Link className="pre-acao" href="/?c=Ofertas">Compre agora</Link></article>
      <article className="pre-editorial"><h2>Novidades</h2><Link href="/?c=Novidades"><img src="/editorial/composicao-azul-480.webp" srcSet="/editorial/composicao-azul-480.webp 480w, /editorial/composicao-azul-960.webp 960w" sizes="(max-width: 600px) 90vw, 240px" alt="Composição com camiseta azul, bermuda bege e relógio" width={960} height={540} loading="lazy" decoding="async" /><p>Veja o que chegou à loja.</p></Link><Link className="pre-acao" href="/?c=Novidades">Descubra mais</Link></article>
      <section className="footer-coluna footer-contato"><h2>Contato</h2>
        <div className="footer-miolo">
          <div className="footer-atendimento"><a href={whatsappUrl(l.whatsapp || contato.telefone)} target="_blank" rel="noopener noreferrer">CHAT</a><p className="footer-horarios">seg-sex: 09h às 18h<br />sáb: 09h às 13h<br />Exceto Feriados</p></div>
          <div className="footer-atendimento"><a href={whatsappUrl(l.whatsapp || contato.telefone)} target="_blank" rel="noopener noreferrer">{l.whatsapp || '+55 37 99801-6356'}</a><p className="footer-horarios">seg-sex: 09h às 18h<br />sáb: 09h às 13h<br />Exceto Feriados</p></div>
          <div className="footer-email"><span>E-mail:</span><a href={`mailto:${l.email || 'eder.modas@yahoo.com.br'}`}>{l.email || 'eder.modas@yahoo.com.br'}</a></div>
          <a className="footer-localizador" href={contato.mapa} target="_blank" rel="noopener noreferrer">Localizador de loja</a>
        </div><a className="pre-acao" href={whatsappUrl(l.whatsapp || contato.telefone)} target="_blank" rel="noopener noreferrer">Ajuda & contato</a>
      </section>
      <nav className="footer-coluna" aria-label="Serviços e pagamentos"><h2>Serviços</h2><div className="footer-miolo footer-lista"><Link href="/?c=Ofertas">Promoções</Link><Link href="/trocas#devolucoes-gratuitas">Devoluções gratuitas</Link><Link href="/conta">Status do pedido</Link><Link href="/pagamentos">Pagamento seguro</Link><FormasRodape seguranca={false} /></div><Link className="pre-acao" href="/entregas">Serviço cliente</Link></nav>
      <nav className="footer-coluna" aria-label="Sobre a gente"><h2>Sobre a gente</h2><div className="footer-miolo footer-lista"><Link href="/sobre">Conheça a Eder Modas</Link><Link href="/sobre#heel-clothing">Heel Clothing</Link><Link href="/entregas">Nossa loja e entregas</Link><Link href="/opiniao">Fale com a gente</Link><Link href="/privacidade">Política de privacidade</Link><ConexaoSegura /></div><Link className="pre-acao" href="/sobre">Site institucional</Link></nav>
    </div>
    <div className="pre-social">
      <div className="pre-social-redes">
        <div className="rede-grupo"><span>SIGA A GENTE:</span><a className="rede-icone" href={contato.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram da Eder Modas"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1" fill="currentColor" stroke="none"/></svg></a></div>
        <div className="rede-grupo"><span>ENTRE EM CONTATO:</span><a className="rede-icone" href={whatsappUrl(l.whatsapp || contato.telefone)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da Eder Modas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18 4 21l4-1a9 9 0 1 0-3-2Z"/><path d="m8 7 2 3-1 1c1 2 2 3 4 4l1-1 3 2c-1 3-4 2-7 0S6 10 8 7Z"/></svg></a></div>
      </div>
      <span className="pre-pais">Brasil · R$</span>
    </div>
  </section>;
}
