import { EntradaPainel } from '@/components/EntradaPainel';
import { redirect } from 'next/navigation';
import { usuarioAtual, PODE } from '@/lib/auth';
import { sair } from '../login/actions';
import { Lateral } from './nav';
import { AvisosDesktop } from '@/components/AvisosDesktop';
import { LogoCompleta } from '@/components/Marca';

export const dynamic = 'force-dynamic';
const ITENS = [
  { href: '/', grupo: 'Loja', nome: 'Visão geral', ic: 'inicio', area: 'inicio' },
  { href: '/pedidos', grupo: 'Loja', nome: 'Vendas', ic: 'pedidos', area: 'pedidos' },
  { href: '/loja', grupo: 'Loja', nome: 'Loja online', ic: 'loja', area: 'loja' },
  { href: '/produtos', grupo: 'Loja', nome: 'Produtos', ic: 'produtos', area: 'produtos' },
  { href: '/pedidos/estoque', grupo: 'Loja', nome: 'Estoque', ic: 'estoque', area: 'pedidos' },
  { href: '/compras', grupo: 'Loja', nome: 'Compras', ic: 'compras', area: 'compras' },
  { href: '/analise', grupo: 'Loja', nome: 'Curva ABC', ic: 'analise', area: 'analise' },
  { href: '/caixa', grupo: 'Dinheiro', nome: 'Caixa e previsão', ic: 'caixa', area: 'caixa' },
  { href: '/cobranca', grupo: 'Dinheiro', nome: 'Cobrança', ic: 'cobranca', area: 'cobranca' },
  { href: '/comissoes', grupo: 'Dinheiro', nome: 'Comissões', ic: 'comissoes', area: 'comissoes' },
  { href: '/metas', grupo: 'Dinheiro', nome: 'Metas', ic: 'metas', area: 'metas' },
  { href: '/central', grupo: 'Clientes e IA', nome: 'Central de clientes', ic: 'central', area: 'central' },
  { href: '/diretoria', grupo: 'Clientes e IA', nome: 'IA e diretoria', ic: 'diretoria', area: 'diretoria' },
  { href: '/config', grupo: 'Conta', nome: 'Configurações', ic: 'config', area: 'config' },
];
const PAPEL = { dono: 'Dono', financeiro: 'Financeiro', atendimento: 'Atendimento' };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await usuarioAtual();
  if (!u) redirect('/login');
  const itens = ITENS.filter((i) => PODE[i.area].includes(u.papel)).map(({ area, ...i }) => i);
  return (
    <div className="shell">
      <EntradaPainel />
      <a className="skip" href="#conteudo">Pular para o conteúdo</a>
      <Lateral itens={itens} marca={<LogoCompleta className="brand-g" decorativa />} nome={u.nome} papel={PAPEL[u.papel]}>
        <form action={sair}><button type="submit" className="sair">Sair</button></form>
      </Lateral>
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <AvisosDesktop />
    </div>
  );
}
