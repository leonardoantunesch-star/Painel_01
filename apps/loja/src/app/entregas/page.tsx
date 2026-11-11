import Link from 'next/link';
export const metadata = { title: 'Entregas e retirada' };
export default function Entregas() {
  return <div className="wrap legal"><h1>Entregas e retirada</h1><p>Informe seu CEP ao finalizar a compra para consultar as transportadoras disponíveis, o valor do frete e o prazo estimado pelo Melhor Envio.</p><h2>Frete grátis acima de R$ 350</h2><p>Nas compras com subtotal de peças acima de R$ 350, o envio econômico disponível para seu CEP é gratuito. O limite considera os preços vigentes das peças, antes do desconto adicional do Pix. O desconto do Pix não se aplica ao frete.</p><h2>Prazo de entrega</h2><p>O prazo exibido na cotação é uma estimativa em dias úteis após a postagem. A equipe informa a postagem e acompanha seu envio.</p><h2>Retirada em Itaúna</h2><p>A retirada na loja é gratuita. Aguarde a confirmação de que seu pedido está pronto antes de ir à loja.</p><Link href="/conta">Acompanhe seu pedido</Link><Link href="/">Voltar à loja</Link></div>;
}
