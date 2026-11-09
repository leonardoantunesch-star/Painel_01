'use client';
import { useMemo, useState, useTransition } from 'react';
import { movimentar, type Resultado } from './actions';
import { MOTIVOS_ENTRADA, MOTIVOS_BAIXA } from './motivos';

type Prod = { id: number; nome: string; preco: number; estoque: [string, number][] };
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Um formulário para as duas operações: colocar peças no estoque e dar baixa.
export function Movimento({ tipo, produtos }: { tipo: 'entrada' | 'baixa'; produtos: Prod[] }) {
  const mapa = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);
  const pre = tipo === 'entrada' ? 'en' : 'bx';
  const primeiroTam = (id: number) => { const p = mapa.get(id); if (!p) return ''; return tipo === 'baixa' ? (p.estoque.find(([, n]) => n > 0)?.[0] ?? '') : (p.estoque[0]?.[0] ?? ''); };
  const nova = () => { const id = produtos[0]?.id ?? 0; return { produtoId: id, tamanho: primeiroTam(id), qtd: 1 }; };
  const [itens, setItens] = useState([nova()]);
  const motivos = tipo === 'entrada' ? MOTIVOS_ENTRADA : MOTIVOS_BAIXA;
  const [motivo, setMotivo] = useState<string>(motivos[0]);
  const [res, setRes] = useState<Resultado>({}); const [pend, start] = useTransition(); const [chave, setChave] = useState(0);
  const venda = tipo === 'baixa' && motivo === 'Vendido na loja';
  const sugerido = itens.reduce((s, i) => s + (mapa.get(i.produtoId)?.preco ?? 0) * i.qtd, 0);
  const muda = (k: number, v: Partial<ReturnType<typeof nova>>) => setItens(itens.map((x, j) => (j === k ? { ...x, ...v } : x)));
  if (!produtos.length) return <p className="muted">Cadastre os produtos em Produtos e estoque primeiro.</p>;
  return (
    <form key={chave} className="grid" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setRes({}); start(async () => {
      const r = await movimentar({ tipo, motivo, obs: String(f.get('obs') || ''), valor: String(f.get('valor') || ''), pagamento: venda ? String(f.get('pagamento')) : undefined, itens });
      setRes(r); if (r.ok) { setItens([nova()]); setMotivo(motivos[0]); setChave((x) => x + 1); } }); }}>
      <ul className="list">{itens.map((it, k) => { const p = mapa.get(it.produtoId); return (
        <li key={k} className="row" style={{ alignItems: 'end' }}>
          <div className="field" style={{ flex: '3 1 200px' }}><label htmlFor={`${pre}-p-${k}`}>Produto</label><select id={`${pre}-p-${k}`} value={it.produtoId} onChange={(e) => { const id = Number(e.target.value); muda(k, { produtoId: id, tamanho: primeiroTam(id) }); }}>{produtos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
          <div className="field" style={{ flex: '1 1 110px' }}><label htmlFor={`${pre}-t-${k}`}>{tipo === 'baixa' ? 'Tamanho (estoque)' : 'Tamanho'}</label>
            {tipo === 'baixa'
              ? <select id={`${pre}-t-${k}`} value={it.tamanho} onChange={(e) => muda(k, { tamanho: e.target.value })}>{p?.estoque.map(([t, n]) => <option key={t} value={t} disabled={n <= 0}>{t} ({n})</option>)}</select>
              : <><input id={`${pre}-t-${k}`} list={`${pre}-tl-${k}`} value={it.tamanho} maxLength={4} required onChange={(e) => muda(k, { tamanho: e.target.value.toUpperCase() })} aria-describedby={`${pre}-th-${k}`} /><datalist id={`${pre}-tl-${k}`}>{p?.estoque.map(([t]) => <option key={t} value={t} />)}</datalist></>}
          </div>
          <div className="field" style={{ flex: '0 1 90px' }}><label htmlFor={`${pre}-q-${k}`}>Qtd.</label><input id={`${pre}-q-${k}`} type="number" min={1} max={999} value={it.qtd} onChange={(e) => muda(k, { qtd: Math.max(1, Number(e.target.value) || 1) })} /></div>
          {itens.length > 1 && <button type="button" className="btn line sm" onClick={() => setItens(itens.filter((_, j) => j !== k))} aria-label={`Remover peça ${k + 1}`}>Remover</button>}
          {tipo === 'entrada' && <small id={`${pre}-th-${k}`} className="muted" style={{ flexBasis: '100%', marginTop: -4 }}>Estoque hoje: {p?.estoque.map(([t, n]) => `${t}: ${n}`).join(' · ') || 'nenhum'}</small>}
        </li>); })}</ul>
      <button type="button" className="btn line sm" style={{ justifySelf: 'start' }} onClick={() => setItens([...itens, nova()])}>Adicionar outra peça</button>
      <div className="grid g2" style={{ gap: 10, alignItems: 'start' }}>
        <div className="field"><label htmlFor={`${pre}-motivo`}>Motivo</label><select id={`${pre}-motivo`} value={motivo} onChange={(e) => setMotivo(e.target.value)}>{motivos.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div className="field"><label htmlFor={`${pre}-obs`}>Observação {motivo === 'Outro' ? '' : '(opcional)'}</label><input id={`${pre}-obs`} name="obs" maxLength={200} required={motivo === 'Outro'} placeholder={tipo === 'entrada' ? 'Ex.: chegou do fornecedor sem nota' : 'Ex.: costura aberta na manga'} /></div>
      </div>
      {venda && <div className="grid g2" style={{ gap: 10, alignItems: 'start' }}>
        <div className="field"><label htmlFor="bx-valor">Valor recebido (R$)</label><input key={sugerido} id="bx-valor" name="valor" inputMode="decimal" required defaultValue={(sugerido / 100).toFixed(2).replace('.', ',')} aria-describedby="bx-valor-d" /><small id="bx-valor-d" className="muted">Pelo preço da loja: {brl(sugerido)}. Ajuste se deu desconto.</small></div>
        <div className="field"><label htmlFor="bx-pag">Pagamento</label><select id="bx-pag" name="pagamento"><option value="pix">Pix</option><option value="cartao">Cartão</option><option value="dinheiro">Dinheiro</option></select></div>
      </div>}
      {res.erro && <p className="err" role="alert">{res.erro}</p>}
      {res.ok && <p className="tag ok" role="status" style={{ whiteSpace: 'normal' }}>{res.ok}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Salvando...' : tipo === 'entrada' ? 'Colocar no estoque' : venda ? 'Dar baixa e registrar venda' : 'Dar baixa'}</button>
    </form>
  );
}
