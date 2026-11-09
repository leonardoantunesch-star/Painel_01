import { exigir } from '@/lib/auth';
import { db, produtos, imagens, brl, entradasEstoque } from '@eder/db';
import { asc } from 'drizzle-orm';
import { Fotos } from './fotos-form';
import { FormProduto } from './form';

export const metadata = { title: 'Produtos e estoque' };

export default async function Produtos() {
  await exigir('produtos');
  const [ps, fs] = await Promise.all([db.select().from(produtos).orderBy(asc(produtos.categoria), asc(produtos.nome)), db.select({ id: imagens.id, produtoId: imagens.produtoId }).from(imagens).orderBy(asc(imagens.ordem), asc(imagens.id))]);
  const baixo = ps.filter((p) => p.ativo && Object.values(p.estoque).some((n) => n <= p.estoqueMinimo));
  return (
    <>
      <div className="top"><div><h1>Produtos e estoque</h1><p>O que aparece na loja online: fotos, preços, tamanhos e estoque.</p></div></div>
      {baixo.length > 0 && <div className="alerta warn" role="status"><strong>Estoque acabando:</strong>&nbsp;{baixo.map((p) => `${p.nome} (${entradasEstoque(p.estoque).filter(([, n]) => n <= p.estoqueMinimo).map(([t, n]) => `${t}: ${n}`).join(', ')})`).join('; ')}.</div>}
      <section className="card" style={{ marginBottom: 16 }}><h2>Novo produto</h2><FormProduto /></section>
      <ul className="list">{ps.map((p) => <li key={p.id} className="card"><details><summary style={{ cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><strong>{p.nome}</strong><span className="muted">{p.categoria} · {brl(p.precoPromo ?? p.preco)} · estoque {entradasEstoque(p.estoque).map(([t, n]) => `${t} ${n}`).join(', ')}</span>{!p.ativo && <span className="tag n">Fora da loja</span>}{p.exemplo && <span className="tag warn">Exemplo</span>}{fs.some((f) => f.produtoId === p.id) ? <span className="tag ok">{fs.filter((f) => f.produtoId === p.id).length === 1 ? '1 foto' : `${fs.filter((f) => f.produtoId === p.id).length} fotos`}</span> : <span className="tag n">Sem foto</span>}</summary><div style={{ marginTop: 12, display: 'grid', gap: 18 }}><Fotos produtoId={p.id} nome={p.nome} fotos={fs.filter((f) => f.produtoId === p.id)} /><FormProduto p={p} /></div></details></li>)}</ul>
    </>
  );
}
