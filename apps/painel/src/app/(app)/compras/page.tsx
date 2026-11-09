import { exigir } from '@/lib/auth';
import { db, fornecedores, compras, produtos, contas, brl, dataBR, hoje, ordenarTamanhos } from '@eder/db';
import { asc, desc, eq, and, isNull, sql } from 'drizzle-orm';
import { FormFornecedor, NovaCompra } from './forms';

export const metadata = { title: 'Compras e fornecedores' };

export default async function Compras() {
  await exigir('compras');
  const [fs, cs, ps, abertas] = await Promise.all([
    db.select().from(fornecedores).orderBy(asc(fornecedores.nome)),
    db.select().from(compras).orderBy(desc(compras.data), desc(compras.id)).limit(30),
    db.select().from(produtos).where(eq(produtos.ativo, true)).orderBy(asc(produtos.nome)),
    db.select({ fornecedor: contas.fornecedor, total: sql<number>`sum(${contas.valor})::int`, prox: sql<string>`min(${contas.vencimento})::text` }).from(contas).where(and(eq(contas.tipo, 'pagar'), isNull(contas.pagoEm), sql`(${contas.compraId} is not null or ${contas.categoria} = 'Mercadoria')`)).groupBy(contas.fornecedor),
  ]);
  const nome = new Map(fs.map((f) => [f.id, f.nome]));
  const ativos = fs.filter((f) => f.ativo);
  const mes = hoje().slice(0, 7);
  const noMes = cs.filter((c) => c.data.startsWith(mes)).reduce((s, c) => s + c.total, 0);
  return (
    <>
      <div className="top"><div><h1>Compras e fornecedores</h1><p>Cada compra soma no estoque, atualiza o custo médio das peças e entra nas contas a pagar do caixa.</p></div></div>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <div className="card kpi"><div className="k">Compras neste mês</div><div className="v">{brl(noMes)}</div></div>
        <div className="card kpi"><div className="k">Mercadoria a pagar</div><div className="v">{brl(abertas.reduce((s, a) => s + a.total, 0))}</div></div>
        <div className="card kpi"><div className="k">Fornecedores ativos</div><div className="v">{ativos.length}</div></div>
      </div>
      <section className="card" style={{ marginBottom: 16 }}><h2>Registrar compra</h2>
        <NovaCompra hoje={hoje()} fornecedores={ativos} produtos={ps.map((p) => ({ id: p.id, nome: p.nome, custo: p.custo, tamanhos: ordenarTamanhos(Object.keys(p.estoque)) }))} />
      </section>
      <section className="card tbl-wrap" style={{ marginBottom: 16 }}><h2>Últimas compras</h2>
        <table><thead><tr><th>Data</th><th>Fornecedor</th><th>Peças</th><th className="num">Total</th><th>Pagamento</th></tr></thead><tbody>
          {cs.length === 0 && <tr><td colSpan={5} className="muted">Nenhuma compra registrada ainda.</td></tr>}
          {cs.map((c) => <tr key={c.id}><td>{dataBR(c.data)}</td><td>{nome.get(c.fornecedorId)}{c.nota && <span className="muted"> · NF {c.nota}</span>}</td>
            <td>{c.itens.map((i) => `${i.qtd}× ${i.nome} ${i.tamanho}`).join(', ')}</td><td className="num">{brl(c.total)}</td><td>{c.parcelas > 1 ? `${c.parcelas}x` : '1x'}</td></tr>)}
        </tbody></table>
      </section>
      <section className="card" style={{ marginBottom: 16 }}><h2>Fornecedores</h2>
        <ul className="list" style={{ marginBottom: 16 }}>{fs.map((f) => { const a = abertas.find((x) => x.fornecedor === f.nome); return (
          <li key={f.id}><details><summary style={{ cursor: 'pointer' }}><strong>{f.nome}</strong> <span className="muted">· prazo {f.prazoDias} dias{f.contato ? ` · ${f.contato}` : ''}{a ? ` · em aberto ${brl(a.total)}, próximo vencimento ${dataBR(a.prox)}` : ''}</span></summary>
            <div style={{ marginTop: 10 }}><FormFornecedor f={f} /></div></details></li>); })}
          {fs.length === 0 && <li className="muted">Nenhum fornecedor cadastrado.</li>}
        </ul>
        <h3>Novo fornecedor</h3><FormFornecedor />
      </section>
    </>
  );
}
