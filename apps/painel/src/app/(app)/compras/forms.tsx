'use client';
import { useActionState, useMemo, useState, useTransition } from 'react';
import { salvarFornecedor, registrarCompra, type EstadoForn } from './actions';

type Prod = { id: number; nome: string; custo: number | null; tamanhos: string[] };
type Forn = { id: number; nome: string; contato: string | null; whatsapp: string | null; prazoDias: number; obs: string | null };
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = (v: string) => Math.round(parseFloat(v.replace(/\./g, '').replace(',', '.') || '0') * 100) || 0;

export function FormFornecedor({ f }: { f?: Forn }) {
  const [st, act, pend] = useActionState<EstadoForn, FormData>(salvarFornecedor, {});
  const v = st.v ?? {}; const id = f ? `f${f.id}` : 'fn';
  return (
    <form action={act} className="grid" style={{ gap: 10 }} key={st.ok ?? 'f'}>
      {f && <input type="hidden" name="id" value={f.id} />}
      <div className="grid g2" style={{ gap: 10 }}>
        <div className="field"><label htmlFor={`${id}-nome`}>Nome</label><input id={`${id}-nome`} name="nome" required maxLength={80} defaultValue={v.nome ?? f?.nome ?? ''} /></div>
        <div className="field"><label htmlFor={`${id}-contato`}>Pessoa de contato (opcional)</label><input id={`${id}-contato`} name="contato" maxLength={80} defaultValue={v.contato ?? f?.contato ?? ''} /></div>
        <div className="field"><label htmlFor={`${id}-wa`}>WhatsApp (opcional)</label><input id={`${id}-wa`} name="whatsapp" inputMode="tel" maxLength={20} defaultValue={v.whatsapp ?? f?.whatsapp ?? ''} /></div>
        <div className="field"><label htmlFor={`${id}-prazo`}>Prazo de pagamento (dias)</label><input id={`${id}-prazo`} name="prazoDias" type="number" min={0} max={180} defaultValue={v.prazoDias ?? f?.prazoDias ?? 30} /></div>
      </div>
      <div className="field"><label htmlFor={`${id}-obs`}>Observações (opcional)</label><input id={`${id}-obs`} name="obs" maxLength={300} defaultValue={v.obs ?? f?.obs ?? ''} /></div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}
      {st.ok && <p className="tag ok" role="status">{st.ok}</p>}
      <button className="btn sm" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Salvando...' : f ? 'Salvar fornecedor' : 'Cadastrar fornecedor'}</button>
    </form>
  );
}

export function NovaCompra({ produtos, fornecedores, hoje }: { produtos: Prod[]; fornecedores: Forn[]; hoje: string }) {
  const novo = () => ({ produtoId: produtos[0]?.id ?? 0, tamanho: produtos[0]?.tamanhos[0] ?? '', qtd: 1, custo: '' });
  const [itens, setItens] = useState([novo()]);
  const [pag, setPag] = useState('prazo'); const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [pend, start] = useTransition(); const [chave, setChave] = useState(0);
  const mapa = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);
  const total = itens.reduce((s, i) => s + reais(i.custo) * i.qtd, 0);
  const muda = (k: number, v: Partial<ReturnType<typeof novo>>) => setItens(itens.map((x, j) => (j === k ? { ...x, ...v } : x)));
  if (!fornecedores.length) return <p className="muted">Cadastre um fornecedor primeiro (abaixo).</p>;
  if (!produtos.length) return <p className="muted">Cadastre os produtos em Produtos e estoque antes de registrar compras.</p>;
  return (
    <form key={chave} className="grid" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setMsg({}); start(async () => {
      const r = await registrarCompra({ fornecedorId: Number(f.get('fornecedor')), data: String(f.get('data')), nota: String(f.get('nota') || ''), pagamento: pag, parcelas: Number(f.get('parcelas') || 1), itens });
      setMsg(r); if (r.ok) { setItens([novo()]); setChave((x) => x + 1); } }); }}>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="fornecedor">Fornecedor</label><select id="fornecedor" name="fornecedor">{fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></div>
        <div className="field"><label htmlFor="data">Data da compra</label><input id="data" name="data" type="date" max={hoje} defaultValue={hoje} required /></div>
        <div className="field"><label htmlFor="nota">Nota fiscal (opcional)</label><input id="nota" name="nota" maxLength={40} /></div>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ fontWeight: 600, marginBottom: 8 }}>Peças compradas</legend>
        <ul className="list">{itens.map((it, k) => { const p = mapa.get(it.produtoId); return (
          <li key={k} className="row">
            <div className="field" style={{ flex: '3 1 220px' }}><label htmlFor={`cp-${k}`}>Produto</label><select id={`cp-${k}`} value={it.produtoId} onChange={(e) => { const np = mapa.get(Number(e.target.value)); muda(k, { produtoId: Number(e.target.value), tamanho: np?.tamanhos[0] ?? '' }); }}>{produtos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
            <div className="field" style={{ flex: '1 1 100px' }}><label htmlFor={`ct-${k}`}>Tamanho</label><input id={`ct-${k}`} list={`tams-${k}`} value={it.tamanho} maxLength={4} required onChange={(e) => muda(k, { tamanho: e.target.value.toUpperCase() })} /><datalist id={`tams-${k}`}>{p?.tamanhos.map((t) => <option key={t} value={t} />)}</datalist></div>
            <div className="field" style={{ flex: '0 1 90px' }}><label htmlFor={`cq-${k}`}>Qtd.</label><input id={`cq-${k}`} type="number" min={1} max={999} value={it.qtd} onChange={(e) => muda(k, { qtd: Math.max(1, Number(e.target.value) || 1) })} /></div>
            <div className="field" style={{ flex: '1 1 130px' }}><label htmlFor={`cc-${k}`}>Custo por peça (R$)</label><input id={`cc-${k}`} inputMode="decimal" placeholder={p?.custo ? (p.custo / 100).toFixed(2).replace('.', ',') : '0,00'} value={it.custo} required onChange={(e) => muda(k, { custo: e.target.value })} /></div>
            {itens.length > 1 && <button type="button" className="btn line sm" onClick={() => setItens(itens.filter((_, j) => j !== k))} aria-label={`Remover peça ${k + 1}`}>Remover</button>}
          </li>); })}</ul>
        <button type="button" className="btn line sm" style={{ marginTop: 8 }} onClick={() => setItens([...itens, novo()])}>Adicionar peça</button>
      </fieldset>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="cpag">Pagamento</label><select id="cpag" value={pag} onChange={(e) => setPag(e.target.value)}><option value="prazo">A prazo (vira conta a pagar)</option><option value="pago">Já paga (sai do caixa hoje)</option></select></div>
        {pag === 'prazo' && <div className="field"><label htmlFor="parcelas">Parcelas</label><select id="parcelas" name="parcelas" defaultValue="1">{Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}x</option>)}</select></div>}
      </div>
      <p style={{ fontSize: 20 }}>Total: <strong>{brl(total)}</strong></p>
      {msg.erro && <p className="err" role="alert">{msg.erro}</p>}
      {msg.ok && <p className="tag ok" role="status">{msg.ok}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Registrando...' : 'Registrar compra'}</button>
    </form>
  );
}
