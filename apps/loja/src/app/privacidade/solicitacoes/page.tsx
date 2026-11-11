import { PaginaPolitica } from '@/components/PaginaPolitica';
import { loja } from '@/lib/dados';
import { dadosEmpresa, linkEmail } from '@/lib/empresa';

export const metadata = { title: 'Solicitações sobre dados pessoais' };

export default async function Solicitacoes() {
  const empresa = dadosEmpresa(await loja());
  const exclusao = linkEmail(empresa.email, 'Solicitação de exclusão de dados pessoais', 'Olá, Eder Modas. Gostaria de solicitar a exclusão dos meus dados pessoais. Por favor, indiquem os próximos passos para localizar meu cadastro e confirmar minha identidade.');
  const outros = linkEmail(empresa.email, 'Solicitação sobre dados pessoais', 'Olá, Eder Modas. Gostaria de fazer uma solicitação sobre meus dados pessoais.\n\nMeu pedido é: ');
  return <PaginaPolitica titulo="Solicitações sobre dados pessoais">
    <p>Use este canal para pedir a exclusão, o acesso ou a correção dos seus dados, ou para tirar dúvidas sobre seu cadastro. Os botões abrem uma mensagem no seu aplicativo de e-mail para você revisar e enviar.</p>
    <div className="row"><a className="btn" href={exclusao}>Solicitar exclusão de dados</a><a className="btn line" href={outros}>Fazer outra solicitação</a></div>
    <p>Você também pode escrever para <a href={`mailto:${empresa.email}`}>{empresa.email}</a>. Informe o que deseja e um contato que a loja possa usar para responder. Envie documentos somente se a equipe indicar um meio seguro de confirmar sua identidade.</p>
    <h2>Como o pedido é analisado</h2>
    <p>A equipe pode confirmar sua identidade antes de fornecer ou alterar informações. Dados que precisem ser mantidos por obrigação legal ou outra hipótese aplicável serão avaliados separadamente, com explicação sobre o que pode ser excluído.</p>
  </PaginaPolitica>;
}
