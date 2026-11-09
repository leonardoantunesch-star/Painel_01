import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { db, produtos, movimentos, usuarios, brl, entradasEstoque } from '@eder/db';
import { asc, desc, eq } from 'drizzle-orm';
import { AbasVendas } from '../abas';
import { Movimento } from './form';

export const metadata = { title: 'Entrada e baixa de produtos' };

export default async function Estoque() {
  const u = await exigir('pedidos');
  const [ps, ms, us] = await Promise.all([
    db.select().from(produtos).where(eq(produtos.ativo, true)).orderBy(asc(produtos.nome)),
    db.select().from(movimentos).orderBy(desc(movimentos.criadoEm)).limit(40),
    db.select({ id: usuarios.id, nome: usuarios.nome }).from(usuarios),
  ]);
  const nomeP = new Map(ps.map((p) => [p.id, p.nome])); const nomeU = new Map(us.map((x) => [x.id, x.nome]));
  const lista = ps.map((p) => ({ id: p.id, nome: p.nome, preco: p.precoPromo ?? p.preco, estoque: entradasEstoque(p.estoque) }));
  return (
    <>
      <div className="top"><div><h1>Vendas</h1><p>Coloque peças no estoque ou dê baixa quando uma peça sai da loja. Tudo fica registrado com o motivo e quem fez.</p></div></div>
      <AbasVendas atual="estoque" papel={u.papel} />
      <div className="grid g2" style={{ alignItems: 'start', marginBottom: 16 }}>
        <section className="card" aria-labelledby="h-en"><h2 id="h-en">Colocar produtos no estoque</h2>
          <p className="muted" style={{ marginBottom: 12 }}>Para peças que chegaram, devoluções e acertos. Comprou de fornecedor? Use <Link href="/compras">Compras</Link>, que também lança o custo e a conta a pagar.{u.papel === 'dono' && <> Peça nova na loja? Cadastre antes em <Link href="/produtos">Produtos e estoque</Link>.</>}</p>
          <Movimento tipo="entrada" produtos={lista} />
        </section>
        <section className="card" aria-labelledby="h-bx"><h2 id="h-bx">Dar baixa em produtos</h2>
          <p className="muted" style={{ marginBottom: 12 }}>Para peças vendidas na loja, com defeito, trocadas, dadas de brinde ou perdidas. Em "Vendido na loja", a venda entra no caixa junto.</p>
          <Movimento tipo="baixa" produtos={lista} />
        </section>
      </div>
      <section className="card tbl-wrap" aria-labelledby="h-hist"><h2 id="h-hist">Últimas entradas e baixas</h2>
        <table><thead><tr><th>Quando</th><th>Produto</th><th>Movimento</th><th>Motivo</th><th>Quem</th></tr></thead><tbody>
          {ms.length === 0 && <tr><td colSpan={5} className="muted">Nenhuma entrada ou baixa registrada ainda.</td></tr>}
          {ms.map((m) => <tr key={m.id}>
            <td>{m.criadoEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</td>
            <td>{nomeP.get(m.produtoId) ?? 'Produto removido'} <span className="muted">· {m.tamanho}</span></td>
            <td><span className={`tag ${m.tipo === 'entrada' ? 'ok' : 'n'}`}>{m.tipo === 'entrada' ? `+${m.qtd} no estoque` : `-${m.qtd} baixa`}</span></td>
            <td>{m.motivo}{m.valor ? ` · ${brl(m.valor)}` : ''}{m.obs && <><br /><span className="muted">{m.obs}</span></>}</td>
            <td>{m.usuarioId ? nomeU.get(m.usuarioId) : '–'}</td>
          </tr>)}
        </tbody></table>
      </section>
    </>
  );
}
