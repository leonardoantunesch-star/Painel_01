import Link from 'next/link';
export default function Retorno() {
  return <div className="wrap legal"><h1>Pagamento em verificação</h1><p>O retorno do Mercado Pago não confirma a aprovação. A confirmação aparece em sua conta após a loja receber e verificar o pagamento.</p><Link className="btn" href="/conta">Acompanhar meu pedido</Link><Link href="/">Voltar à loja</Link></div>;
}
