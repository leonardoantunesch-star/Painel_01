'use client';
import { entradasEstoque } from '@eder/db/src/core/util';
import { useActionState } from 'react';
import { salvarProduto } from './actions';

type Prod = { id: number; nome: string; categoria: string; descricao: string; preco: number; precoPromo: number | null; custo?: number | null; cores: string[]; estoque: Record<string, number>; imagem: string | null; ativo: boolean; destaque: boolean };
const IMGS = ['camiseta', 'camisa', 'calca', 'bermuda', 'jaqueta', 'cinto'];
const v = (c: number | null) => (c === null ? '' : (c / 100).toFixed(2).replace('.', ','));

export function FormProduto({ p }: { p?: Prod }) {
  const [st, acao, pend] = useActionState(salvarProduto, { erro: '', ok: '' });
  const id = p ? `p${p.id}` : 'novo';
  return (
    <form action={acao} className="grid" style={{ gap: 10 }}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor={`${id}-nome`}>Nome</label><input id={`${id}-nome`} name="nome" defaultValue={p?.nome} required maxLength={80} /></div>
        <div className="field"><label htmlFor={`${id}-cat`}>Categoria</label><input id={`${id}-cat`} name="categoria" defaultValue={p?.categoria} required maxLength={40} /></div>
        <div className="field"><label htmlFor={`${id}-img`}>Ilustração (usada enquanto não houver foto)</label>{p?.imagem && !p.imagem.endsWith('.svg') && <small className="muted">Esta peça já tem foto; a ilustração não é usada.</small>}<select id={`${id}-img`} name="imagem" defaultValue={p?.imagem?.match(/\/(\w+)\.svg/)?.[1] ?? 'camiseta'}>{IMGS.map((i) => <option key={i}>{i}</option>)}</select></div>
        <div className="field"><label htmlFor={`${id}-preco`}>Preço (R$)</label><input id={`${id}-preco`} name="preco" defaultValue={v(p?.preco ?? null)} required inputMode="decimal" /></div>
        <div className="field"><label htmlFor={`${id}-custo`}>Custo por peça (opcional)</label><input id={`${id}-custo`} name="custo" defaultValue={v(p?.custo ?? null)} inputMode="decimal" aria-describedby={`${id}-custo-d`} /><small id={`${id}-custo-d`} className="muted">Atualizado sozinho a cada compra registrada.</small></div>
        <div className="field"><label htmlFor={`${id}-promo`}>Preço promocional (opcional)</label><input id={`${id}-promo`} name="precoPromo" defaultValue={v(p?.precoPromo ?? null)} inputMode="decimal" /></div>
        <div className="field"><label htmlFor={`${id}-cores`}>Cores (separadas por vírgula)</label><input id={`${id}-cores`} name="cores" defaultValue={p?.cores.join(', ')} maxLength={200} /></div>
      </div>
      <div className="field"><label htmlFor={`${id}-est`}>Estoque por tamanho (ex.: P:3, M:5, G:2)</label><input id={`${id}-est`} name="estoque" defaultValue={p ? entradasEstoque(p.estoque).map(([k, n]) => `${k}:${n}`).join(', ') : 'P:0, M:0, G:0'} /></div>
      <div className="field"><label htmlFor={`${id}-desc`}>Descrição</label><textarea id={`${id}-desc`} name="descricao" defaultValue={p?.descricao} maxLength={600} rows={3} /></div>
      <div className="row"><label><input type="checkbox" name="ativo" defaultChecked={p?.ativo ?? true} style={{ width: 'auto', minHeight: 0 }} /> Aparece na loja</label><label><input type="checkbox" name="destaque" defaultChecked={p?.destaque} style={{ width: 'auto', minHeight: 0 }} /> Destaque</label></div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{p ? 'Salvar alterações' : 'Cadastrar produto'}</button>
    </form>
  );
}
