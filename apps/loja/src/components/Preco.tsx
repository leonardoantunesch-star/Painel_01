import { brl } from '@eder/db';
import { precoPix } from '@/lib/precos';
export function Preco({ valor, anterior }: { valor: number; anterior?: number | null }) {
  return <div className="preco-bloco">{anterior && anterior > valor ? <s className="preco-anterior">{brl(anterior)}</s> : null}<p className="preco-pix"><strong>{brl(precoPix(valor))}</strong> no Pix <span>5% OFF</span></p><p className="preco-cartao">ou {brl(valor)} no cartão</p></div>;
}
