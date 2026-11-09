import { redirect } from 'next/navigation';
import { clienteAtual } from '@/lib/cliente';
import { Entrar } from './entrar';

export const metadata = { title: 'Minha conta', robots: { index: false } };
export default async function Conta() {
  if (await clienteAtual()) redirect('/conta/painel');
  return <div className="wrap legal"><h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Minha conta</h1><p>Veja seus pedidos e parcelas, e pague com Pix sem precisar chamar a loja.</p><Entrar /></div>;
}
