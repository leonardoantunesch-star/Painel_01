import { AbasVendas } from '../abas';
import { exigir } from '@/lib/auth';
import { db, produtos, usuarios, clientes } from '@eder/db';
import { asc, eq } from 'drizzle-orm';
import { NovaVenda } from './form';

export const metadata = { title: 'Nova venda' };
export default async function Nova() {
  const u = await exigir('pedidos');
  const [ps, us, cs] = await Promise.all([db.select().from(produtos).where(eq(produtos.ativo, true)).orderBy(asc(produtos.nome)), db.select({ id: usuarios.id, nome: usuarios.nome }).from(usuarios).where(eq(usuarios.ativo, true)).orderBy(asc(usuarios.nome)), db.select({ id: clientes.id, nome: clientes.nome }).from(clientes).orderBy(asc(clientes.nome))]);
  return <><div className="top"><div><h1>Vendas</h1><p>Venda no balcão ou fechada no WhatsApp. O estoque baixa na hora e o valor entra no caixa (ou no crediário).</p></div></div>
    <AbasVendas atual="nova" papel={u.papel} />
    <NovaVenda produtos={ps.map((p) => ({ id: p.id, nome: p.nome, preco: p.precoPromo ?? p.preco, estoque: p.estoque }))} vendedores={us} clientes={cs} eu={u.id} /></>;
}
