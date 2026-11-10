import Link from 'next/link';
import { contato, whatsappUrl } from '@/lib/contato';
import type { Loja } from '@/lib/dados';
export function AntesRodape({ loja: l }: { loja: Loja }) {
  return <section className="pre-rodape" aria-label="Informações e atendimento">
    <div className="pre-colunas">
      <article className="pre-editorial"><h2>Promoção</h2><Link href="/?c=Ofertas"><img src="/vitrine/bege-lado-640.webp" alt="Camiseta da coleção Eder Modas" width={640} height={800} loading="lazy" /><p>Encontre as peças em oferta.</p></Link><Link className="pre-acao" href="/?c=Ofertas">Explore as ofertas →</Link></article>
      <article className="pre-editorial"><h2>Novidades</h2><Link href="/?c=Novidades"><img src="/vitrine/azul-frente-640.webp" alt="Modelo com camiseta azul da Eder Modas" width={640} height={800} loading="lazy" /><p>Veja o que chegou à loja.</p></Link><Link className="pre-acao" href="/?c=Novidades">Descubra mais →</Link></article>
      <section><h2>Contato</h2><a href={whatsappUrl(l.whatsapp || contato.telefone)} target="_blank" rel="noopener noreferrer">WhatsApp<br />{l.whatsapp || contato.telefoneExibicao}</a><dl className="horarios"><div><dt>Segunda a sexta</dt><dd>9h às 18h</dd></div><div><dt>Sábado</dt><dd>9h às 13h</dd></div><div><dt>Domingo</dt><dd>Fechado</dd></div></dl><p className="small">Exceto feriados.</p>{l.email && <p><a href={`mailto:${l.email}`}>{l.email}</a></p>}<a className="pre-acao" href={contato.mapa} target="_blank" rel="noopener noreferrer">Encontre a loja →</a></section>
      <nav aria-label="Serviços e pagamentos"><h2>Serviços</h2><Link href="/conta">Acompanhe seu pedido</Link><Link href="/entregas">Entregas para todo o Brasil</Link><Link href="/trocas">Trocas e devoluções</Link><Link href="/pagamentos">Formas de pagamento</Link><div className="formas-pagamento"><span>Pix · 5% OFF</span><span>Cartão · Mercado Pago</span></div><Link className="pre-acao" href="/entregas">Frete grátis acima de R$ 350 →</Link></nav>
      <section><h2>Sobre a gente</h2><p>Moda masculina em Itaúna, com entrega para todo o Brasil.</p><address>Rua Antônio de Matos<br />Centro · Itaúna, MG<br />CEP 35680-030</address><Link href="/privacidade">Política de privacidade</Link><Link href="/opiniao">Deixe sua opinião</Link><a className="pre-acao" href={contato.instagram} target="_blank" rel="noopener noreferrer">Conheça a Eder Modas →</a></section>
    </div>
    <div className="pre-social"><a href={contato.instagram} target="_blank" rel="noopener noreferrer">Siga no Instagram ↗ <strong>@edermodas_oficial</strong></a><span>Brasil · R$</span></div>
  </section>;
}
