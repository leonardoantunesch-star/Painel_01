import { PaginaPolitica } from '@/components/PaginaPolitica';
import { loja } from '@/lib/dados';
import { dadosEmpresa, linkEmail } from '@/lib/empresa';

export const metadata = { title: 'Trocas, cancelamento e reembolso' };

export default async function Trocas() {
  const empresa = dadosEmpresa(await loja());
  const email = linkEmail(empresa.email, 'Cancelamento ou devolução de pedido', 'Olá, Eder Modas. Gostaria de solicitar atendimento para o meu pedido.\n\nCódigo do pedido: \nSolicitação: ');
  return <PaginaPolitica titulo="Trocas, cancelamento e reembolso">
    <h2>Cancelamento e arrependimento</h2>
    <p>Para compras feitas fora da loja física, você pode exercer o direito de arrependimento no prazo de sete dias, contado da contratação ou do recebimento, conforme o art. 49 do Código de Defesa do Consumidor. Avise a equipe pelo canal abaixo, mesmo se o pedido ainda não tiver sido enviado.</p>
    <h2 id="devolucoes-gratuitas">Devoluções gratuitas</h2>
    <p>Na devolução por arrependimento dentro do prazo, a loja orienta o retorno da peça sem cobrar o envio. Entre em contato com o código do pedido para receber as instruções de postagem.</p>
    <h2>Reembolso</h2>
    <p>No arrependimento, a devolução abrange os valores pagos, inclusive o frete da compra, conforme o CDC. A loja solicita o estorno ao processador de pagamento quando aplicável e confirma o encaminhamento pelo canal de atendimento.</p>
    <h2>Defeito ou item incorreto</h2>
    <p>Informe o código do pedido e descreva o problema. A equipe orientará o atendimento de acordo com a situação e os direitos previstos no CDC.</p>
    <h2>Como solicitar</h2>
    <p>Fale com a loja pelo WhatsApp ou envie um e-mail. Informe o código do pedido e o tipo de atendimento que precisa.</p>
    <div className="row"><a className="btn" href={empresa.whatsapp} target="_blank" rel="noopener noreferrer">Solicitar pelo WhatsApp</a><a className="btn line" href={email}>Solicitar por e-mail</a></div>
  </PaginaPolitica>;
}
