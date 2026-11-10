import { loja } from '@/lib/dados';
export const metadata = { title: 'Privacidade' };
export default async function Privacidade() {
  const l = await loja();
  return (
    <div className="wrap legal">
      <div className="draft" role="note"><strong>Rascunho para a loja revisar.</strong> Falta: nome empresarial e CNPJ da loja, e-mail de contato, prazo para guardar pedidos e mensagens, e confirmar a hospedagem (Vercel) e o banco de dados (Supabase).</div>
      <h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Privacidade</h1>
      <p>Esta página explica como a {l.nome} usa os dados de quem compra ou fala com a loja.</p>
      <h2>O que guardamos e para quê</h2>
      <ul>
        <li><strong>Pedido:</strong> nome, WhatsApp, e-mail, CEP e endereço (só se escolher entrega) e as peças. Para preparar, cobrar e entregar o pedido (LGPD, art. 7º, V).</li>
        <li><strong>Opinião:</strong> nome, contato (opcional) e o texto. Para responder e melhorar o atendimento. A mensagem pode ser lida por uma ferramenta de inteligência artificial para separar elogios e problemas, sem seu telefone ou e-mail.</li>
        <li><strong>Minha conta:</strong> para entrar, mandamos um código de 6 números para o WhatsApp já cadastrado nas suas compras. Guardamos só uma versão cifrada do código, que vale por 10 minutos. O acesso fica salvo no seu navegador por 7 dias, num cookie necessário para o login.</li>
        <li><strong>Sacola:</strong> fica só no seu navegador, até você finalizar ou limpar.</li>
      </ul>
      <p>Não usamos cookies de propaganda nem ferramentas de rastreamento. Os dados de cartão são informados diretamente no ambiente do Mercado Pago.</p>
      <h2>Com quem os dados podem ser compartilhados</h2>
      <p>Hospedagem do site e banco de dados (servidores que podem ficar fora do Brasil), WhatsApp (quando você combina o pedido por lá) e, se a loja ligar a inteligência artificial, a Anthropic, que processa o texto das mensagens. O Mercado Pago recebe os dados necessários para processar o pagamento. O Melhor Envio recebe o CEP e os dados das peças para calcular o frete. Não vendemos dados.</p>
      <h2>Seus direitos</h2>
      <p>Você pode pedir acesso, correção ou exclusão dos seus dados{l.whatsapp ? ` pelo WhatsApp ${l.whatsapp}` : ''}{l.email ? ` ou pelo e-mail ${l.email}` : ''}. Também pode reclamar à ANPD (gov.br/anpd).</p>
    </div>
  );
}
