import { FormOpiniao } from './form';
export const metadata = { title: 'Deixe sua opinião' };
export default function Opiniao() {
  return <div className="wrap legal"><h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Deixe sua opinião</h1><p>Conte como foi comprar na Eder Modas ou envie uma sugestão. Se quiser receber resposta, deixe um contato.</p><FormOpiniao /></div>;
}
