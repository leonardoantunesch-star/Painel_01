import Link from 'next/link';
import { PreferenciasCookies } from '@/components/Cookies';
import { IdentificacaoEmpresa } from '@/components/IdentificacaoEmpresa';
import { PaginaPolitica } from '@/components/PaginaPolitica';
import { loja } from '@/lib/dados';
import { dadosEmpresa } from '@/lib/empresa';

export const metadata = { title: 'Política de Privacidade' };

export default async function Privacidade() {
  const empresa = dadosEmpresa(await loja());
  return <PaginaPolitica titulo="Política de Privacidade">
    <p>Veja quais dados a Eder Modas usa ao atender você, receber um pedido ou oferecer acesso à sua conta.</p>
    <IdentificacaoEmpresa empresa={empresa} />
    <h2>Dados usados e finalidades</h2>
    <ul>
      <li><strong>Compra e entrega.</strong> Nome, WhatsApp e itens para registrar o pedido e prestar atendimento. O e-mail vai ao processador de pagamento. CEP e endereço são solicitados para entrega.</li>
      <li><strong>Conta.</strong> Usamos o telefone cadastrado para localizar suas compras e enviar o código de acesso pelo WhatsApp. O código tem validade de dez minutos e é guardado na forma de hash.</li>
      <li><strong>Opiniões.</strong> Usamos a mensagem e, se informados, nome, nota e contato para atender e melhorar o serviço. O formulário é privado.</li>
      <li><strong>Segurança.</strong> O controle de tentativas usa um identificador derivado do IP para limitar abusos. A hospedagem pode processar dados de conexão nos registros do serviço.</li>
    </ul>
    <p>Tratamos os dados necessários à compra e ao atendimento para executar o pedido, atender solicitações e cumprir obrigações aplicáveis. A medição de navegação é opcional e depende da sua escolha.</p>
    <h2>Serviços que recebem dados</h2>
    <ul>
      <li><strong>Mercado Pago.</strong> Recebe a referência do pedido, um identificador técnico da compra, o e-mail e o valor para gerar e confirmar a cobrança. Os dados de cartão são informados no ambiente do Mercado Pago.</li>
      <li><strong>Melhor Envio.</strong> Recebe o CEP de destino e os dados dos itens para cotação. Para enviar o pedido, os dados necessários de entrega são compartilhados com o serviço logístico escolhido.</li>
      <li><strong>WhatsApp.</strong> Processa o número e o conteúdo das conversas ou códigos enviados pelo canal.</li>
      <li><strong>Hospedagem e banco de dados.</strong> Processam ou guardam informações necessárias para operar o site e o painel.</li>
      <li><strong>Análise de atendimento.</strong> Quando a loja habilita o recurso, a Anthropic pode processar textos de atendimento e informações operacionais no painel. Evite escrever dados sensíveis na mensagem.</li>
    </ul>
    <p>Esses serviços podem processar informações fora do Brasil, conforme a infraestrutura contratada.</p>
    <h2>Armazenamento e retenção</h2>
    <p>Dados de pedidos e contatos ficam no sistema da loja para atendimento, execução da compra e obrigações aplicáveis. A retenção varia conforme o tipo de registro. Você pode pedir informações sobre o prazo aplicável ao seu cadastro pelo canal abaixo.</p>
    <h2 id="cookies">Cookies e armazenamento no navegador</h2>
    <ul>
      <li><strong>Necessários.</strong> A sacola fica neste navegador até ser limpa ou a compra ser concluída. A sessão da conta pode durar até sete dias. A chave da tentativa de compra fica na sessão da aba para evitar pedidos duplicados.</li>
      <li><strong>Preferências.</strong> Sua escolha sobre análises fica neste navegador por até 180 dias e pode ser alterada a qualquer momento.</li>
      <li><strong>Análises opcionais.</strong> Se configurado e autorizado, o Google Analytics usa identificadores de navegador e informações de navegação para medir acessos à página inicial e aos produtos. A integração não envia dados de formulários nem termos de busca nas visualizações configuradas.</li>
    </ul>
    <p><PreferenciasCookies /></p>
    <h2>Seus direitos</h2>
    <p>Você pode solicitar acesso, correção, exclusão quando aplicável, informações sobre compartilhamento e revogação do consentimento. Registros que precisem ser conservados por obrigação legal ou outra hipótese prevista na LGPD são avaliados separadamente.</p>
    <p><Link className="btn line" href="/privacidade/solicitacoes">Solicitar acesso, correção ou exclusão</Link></p>
  </PaginaPolitica>;
}
