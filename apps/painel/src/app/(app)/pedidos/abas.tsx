import Link from 'next/link';

// Abas da área de Vendas: pedidos, venda no balcão, entrada e baixa de produtos e importação de extratos.
export function AbasVendas({ atual, papel }: { atual: 'pedidos' | 'nova' | 'estoque' | 'importar'; papel: string }) {
  const abas = [['pedidos', '/pedidos', 'Pedidos'], ['nova', '/pedidos/nova', 'Nova venda'], ['estoque', '/pedidos/estoque', 'Entrada e baixa de produtos'], ...(papel !== 'atendimento' ? [['importar', '/pedidos/importar', 'Importar extrato']] : [])];
  return <nav className="filtros abas" aria-label="Seções de vendas">{abas.map(([k, h, n]) => <Link key={k} className={`btn sm ${k === atual ? '' : 'line'}`} href={h} aria-current={k === atual ? 'page' : undefined}>{n}</Link>)}</nav>;
}
