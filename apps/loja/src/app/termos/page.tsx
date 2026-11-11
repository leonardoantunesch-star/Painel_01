import Link from 'next/link';
import { IdentificacaoEmpresa } from '@/components/IdentificacaoEmpresa';
import { PaginaPolitica } from '@/components/PaginaPolitica';
import { loja } from '@/lib/dados';
import { dadosEmpresa } from '@/lib/empresa';

export const metadata = { title: 'Termos de uso e compra' };

export default async function Termos() {
  const empresa = dadosEmpresa(await loja());
  return <PaginaPolitica titulo="Termos de uso e compra">
    <IdentificacaoEmpresa empresa={empresa} />
    <h2>Produtos e valores</h2>
    <p>Confira as características, o tamanho, a cor e o preço na página da peça. Revise as quantidades, o desconto aplicável, a entrega e o total no resumo antes de finalizar.</p>
    <h2>Pedido e pagamento</h2>
    <p>Informe dados de contato corretos para que a loja possa localizar o pedido e falar com você. O Mercado Pago processa Pix e cartão. O pedido tem um código de identificação e a confirmação depende da aprovação do pagamento.</p>
    <h2>Entrega e retirada</h2>
    <p>Consulte a cobertura e o valor pelo CEP. O prazo apresentado é estimado em dias úteis após a postagem. Para retirada em Itaúna, aguarde a confirmação de que a compra está pronta. <Link href="/entregas">Consulte as condições de entrega</Link>.</p>
    <h2>Atendimento e cancelamento</h2>
    <p>Para corrigir um dado, cancelar ou tratar um problema com uma compra, entre em contato com a loja e informe o código do pedido. Consulte a <Link href="/trocas">política de trocas, cancelamento e reembolso</Link>.</p>
    <p><a href={empresa.whatsapp} target="_blank" rel="noopener noreferrer">Falar com a Eder Modas no WhatsApp</a></p>
  </PaginaPolitica>;
}
