import Link from 'next/link';
export const metadata = { title: 'Formas de pagamento' };
export default function Pagamentos() {
  return <div className="wrap legal"><h1>Formas de pagamento</h1><h2>Pix com 5% de desconto</h2><p>Escolha Pix para receber 5% de desconto sobre o preço vigente de cada peça, inclusive quando ela já estiver em promoção. O valor é arredondado por unidade, em centavos. O frete não recebe esse desconto.</p><p>O QR Code é gerado pelo Mercado Pago. A confirmação ocorre após a verificação do pagamento.</p><h2>Cartão pelo Mercado Pago</h2><p>Ao escolher cartão, você será direcionado ao ambiente do Mercado Pago para informar os dados e conferir as condições disponíveis. O preço das peças no cartão aparece junto ao preço Pix.</p><Link href="/entregas">Entregas e frete grátis</Link><Link href="/">Voltar à loja</Link></div>;
}
