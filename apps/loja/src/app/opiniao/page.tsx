import { FormOpiniao } from './form';
export const metadata = { title: 'Deixe sua opinião' };
export default function Opiniao() {
  return <div className="wrap legal"><h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Deixe sua opinião</h1><p>Elogio, problema ou sugestão: tudo ajuda a loja a melhorar. Se algo deu errado com o seu pedido, conte aqui que a gente procura você.</p><FormOpiniao /></div>;
}
