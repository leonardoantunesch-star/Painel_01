'use client';
import { useMemo, useState, useTransition } from 'react';
import { registrarVenda } from './actions';

type Prod = { id: number; nome: string; preco: number; estoque: Record<string, number> };
type Pessoa = { id: number; nome: string };
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = (v: string) => Math.round(parseFloat(v.replace(/\./g, '').replace(',', '.') || '0') * 100) || 0;

export function NovaVenda({ produtos, vendedores, clientes, eu }: { produtos: Prod[]; vendedores: Pessoa[]; clientes: Pessoa[]; eu: number }) {
  const [itens, setItens] = useState([{ produtoId: produtos[0]?.id ?? 0, tamanho: '', qtd: 1 }]);
  const [pag, setPag] = useState('pix'); const [cli, setCli] = useState(''); const [desc, setDesc] = useState('');
  const [erro, setErro] = useState(''); const [pend, start] = useTransition();
  const mapa = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);
  const total = itens.reduce((s, i) => s + (mapa.get(i.produtoId)?.preco ?? 0) * i.qtd, 0) - reais(desc);
  const muda = (k: number, v: Partial<(typeof itens)[0]>) => setItens(itens.map((x, j) => (j === k ? { ...x, ...v } : x)));
  return (
    <form className="card grid" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setErro(''); start(async () => {
      const r = await registrarVenda({ vendedorId: Number(f.get('vendedor')), clienteId: cli && cli !== 'novo' ? Number(cli) : null, novoNome: cli === 'novo' ? String(f.get('novoNome') || '') : undefined, novoTelefone: cli === 'novo' ? String(f.get('novoTel') || '') : undefined, canal: f.get('canal'), pagamento: pag, parcelas: Number(f.get('parcelas') || 1), desconto: desc, itens: itens.map((i) => ({ ...i, tamanho: i.tamanho || Object.keys(mapa.get(i.produtoId)?.estoque ?? {})[0] || '' })) });
      if (r?.erro) setErro(r.erro); }); }}>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="vendedor">Vendedor</label><select id="vendedor" name="vendedor" defaultValue={eu}>{vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}</select></div>
        <div className="field"><label htmlFor="canal">Onde foi a venda</label><select id="canal" name="canal"><option value="balcao">Balcão da loja</option><option value="whatsapp">WhatsApp</option></select></div>
        <div className="field"><label htmlFor="cli">Cliente</label><select id="cli" value={cli} onChange={(e) => setCli(e.target.value)}><option value="">Sem cadastro</option><option value="novo">Cadastrar cliente novo</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
      </div>
      {cli === 'novo' && <div className="grid g2" style={{ gap: 10 }}><div className="field"><label htmlFor="novoNome">Nome do cliente</label><input id="novoNome" name="novoNome" maxLength={80} required /></div><div className="field"><label htmlFor="novoTel">WhatsApp (opcional)</label><input id="novoTel" name="novoTel" inputMode="tel" maxLength={20} /></div></div>}
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ fontWeight: 600, marginBottom: 8 }}>Peças</legend>
        <ul className="list">{itens.map((it, k) => { const p = mapa.get(it.produtoId); const tams = Object.entries(p?.estoque ?? {}); return (
          <li key={k} className="row">
            <div className="field" style={{ flex: '3 1 220px' }}><label htmlFor={`p-${k}`}>Produto</label><select id={`p-${k}`} value={it.produtoId} onChange={(e) => muda(k, { produtoId: Number(e.target.value), tamanho: '' })}>{produtos.map((x) => <option key={x.id} value={x.id}>{x.nome} · {brl(x.preco)}</option>)}</select></div>
            <div className="field" style={{ flex: '1 1 110px' }}><label htmlFor={`t-${k}`}>Tamanho</label><select id={`t-${k}`} value={it.tamanho || tams[0]?.[0] || ''} onChange={(e) => muda(k, { tamanho: e.target.value })}>{tams.map(([t, n]) => <option key={t} value={t} disabled={n <= 0}>{t} ({n})</option>)}</select></div>
            <div className="field" style={{ flex: '0 1 90px' }}><label htmlFor={`q-${k}`}>Qtd.</label><input id={`q-${k}`} type="number" min={1} max={20} value={it.qtd} onChange={(e) => muda(k, { qtd: Math.max(1, Number(e.target.value) || 1) })} /></div>
            {itens.length > 1 && <button type="button" className="btn line sm" onClick={() => setItens(itens.filter((_, j) => j !== k))} aria-label={`Remover peça ${k + 1}`}>Remover</button>}
          </li>); })}</ul>
        <button type="button" className="btn line sm" style={{ marginTop: 8 }} onClick={() => setItens([...itens, { produtoId: produtos[0]?.id ?? 0, tamanho: '', qtd: 1 }])}>Adicionar peça</button>
      </fieldset>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="pag">Pagamento</label><select id="pag" value={pag} onChange={(e) => setPag(e.target.value)}><option value="pix">Pix</option><option value="cartao">Cartão</option><option value="dinheiro">Dinheiro</option><option value="crediario">Crediário</option></select></div>
        {pag === 'crediario' && <div className="field"><label htmlFor="parcelas">Parcelas</label><select id="parcelas" name="parcelas" defaultValue="3">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}x</option>)}</select></div>}
        <div className="field"><label htmlFor="desc">Desconto em R$ (opcional)</label><input id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} inputMode="decimal" placeholder="0,00" /></div>
      </div>
      <p style={{ fontSize: 20 }}>Total: <strong>{brl(Math.max(0, total))}</strong></p>
      {erro && <p className="err" role="alert">{erro}</p>}
      <button className="btn" disabled={pend} style={{ justifySelf: 'start' }}>{pend ? 'Registrando...' : 'Registrar venda'}</button>
    </form>
  );
}
