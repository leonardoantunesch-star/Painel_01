import { exigirMesmoProvisoria } from '@/lib/auth';
import { FormSenha } from './form';

export const metadata = { title: 'Trocar senha' };
export default async function Senha() {
  const u = await exigirMesmoProvisoria();
  return <><div className="top"><div><h1>Trocar senha</h1><p>{u.trocarSenha ? 'Este é o seu primeiro acesso: crie uma senha só sua.' : 'Use pelo menos 10 caracteres.'}</p></div></div><FormSenha /></>;
}
