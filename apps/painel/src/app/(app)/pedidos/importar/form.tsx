'use client';
import { useActionState, useRef, useState } from 'react';
import { previa, importar, sincronizarMP, sincronizarMLAcao } from './actions';

export function Importar() {
  const [pv, acaoPrevia, pend1] = useActionState(previa, { erro: '', colunas: [] as string[], exemplos: [] as string[][], salvo: null as Record<string, string> | null });
  const [im, acaoImportar, pend2] = useActionState(importar, { erro: '', ok: '' });
  const [origem, setOrigem] = useState('Maquininha');
  const form = useRef<HTMLFormElement>(null);
  const sel = (n: string, rot: string, opc = false) => (
    <div className="field"><label htmlFor={`m-${n}`}>{rot}</label><select id={`m-${n}`} name={n} defaultValue={pv.salvo?.[n] ?? ''} key={pv.colunas.join('|') + n} required={!opc}><option value="">{opc ? 'Não tem' : 'Escolha'}</option>{pv.colunas.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
  );
  return (
    <form ref={form} className="card grid" style={{ gap: 14 }} action={pv.colunas.length ? acaoImportar : acaoPrevia}>
      <div className="grid g3" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="origem">De onde vem o extrato</label><input id="origem" name="origem" value={origem} onChange={(e) => setOrigem(e.target.value)} list="origens" maxLength={40} required /><datalist id="origens">{['Maquininha', 'Mercado Livre', 'Shopee', 'iFood', 'Stone', 'Cielo', 'PagBank', 'Mercado Pago'].map((o) => <option key={o} value={o} />)}</datalist></div>
        <div className="field"><label htmlFor="canal">Tipo</label><select id="canal" name="canal" defaultValue={pv.salvo?.canal ?? 'maquininha'}><option value="maquininha">Maquininha</option><option value="marketplace">Marketplace</option></select></div>
        <div className="field"><label htmlFor="arquivo">Arquivo CSV do extrato</label><input id="arquivo" name="arquivo" type="file" accept=".csv,.txt,text/csv" required /></div>
      </div>
      {pv.colunas.length > 0 && <>
        <p className="muted">Diga qual coluna é cada informação. Na próxima vez, para a mesma origem, as colunas já vêm escolhidas.</p>
        <div className="grid g3" style={{ gap: 10 }}>{sel('data', 'Data da venda')}{sel('valor', 'Valor da venda')}{sel('id', 'Identificador da venda (código, NSU ou nº do pedido)')}{sel('descricao', 'Descrição', true)}{sel('taxa', 'Taxa cobrada', true)}</div>
        <div className="tbl-wrap"><table><caption className="muted" style={{ textAlign: 'left' }}>Primeiras linhas do arquivo</caption><thead><tr>{pv.colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{pv.exemplos.map((l, i) => <tr key={i}>{pv.colunas.map((_, j) => <td key={j}>{l[j]}</td>)}</tr>)}</tbody></table></div>
      </>}
      {(pv.erro || im.erro) && <p className="err" role="alert">{im.erro || pv.erro}</p>}{im.ok && <p className="up" role="status">{im.ok}</p>}
      <div className="row"><button className="btn" disabled={pend1 || pend2}>{pv.colunas.length ? (pend2 ? 'Importando...' : 'Importar vendas') : pend1 ? 'Lendo...' : 'Ler arquivo'}</button></div>
    </form>
  );
}

export function SincronizarMP({ ligado }: { ligado: boolean }) {
  const [st, acao, pend] = useActionState(sincronizarMP, { erro: '', ok: '' });
  return (
    <form action={acao} className="card grid" style={{ gap: 10, marginBottom: 16 }} aria-labelledby="h-mp">
      <h2 id="h-mp">Mercado Pago (maquininha Point e links de pagamento)</h2>
      {ligado ? <>
        <p className="muted">Busca direto no Mercado Pago as vendas aprovadas e lança no caixa com as taxas. Vendas já trazidas antes não entram de novo.</p>
        <div className="row"><div className="field"><label htmlFor="dias">Período</label><select id="dias" name="dias" defaultValue="30"><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option></select></div><button className="btn" disabled={pend}>{pend ? 'Buscando...' : 'Buscar vendas agora'}</button></div>
        {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      </> : <p className="muted">Para buscar sozinho, coloque a chave do Mercado Pago (MP_ACCESS_TOKEN) no projeto do painel. Outras maquininhas e marketplaces: use a importação de extrato abaixo.</p>}
    </form>
  );
}

export function SincronizarML({ conectado, apelido, ultima }: { conectado: boolean; apelido: string; ultima: string }) {
  const [st, acao, pend] = useActionState(sincronizarMLAcao, { erro: '', ok: '' });
  return (
    <form action={acao} className="card grid" style={{ gap: 10, marginBottom: 16 }} aria-labelledby="h-ml">
      <h2 id="h-ml">Mercado Livre</h2>
      {conectado ? <>
        <p className="muted">Conta {apelido || 'conectada'}. As vendas pagas entram todo dia sozinhas{ultima ? ` (última busca em ${ultima})` : ''}, com a tarifa do Mercado Livre lançada como saída. Para baixar o estoque, use no anúncio o SKU igual ao endereço do produto na loja.</p>
        <div className="row"><div className="field"><label htmlFor="ml-dias">Período</label><select id="ml-dias" name="dias" defaultValue="30"><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option></select></div><button className="btn" disabled={pend}>{pend ? 'Buscando...' : 'Buscar vendas agora'}</button></div>
        {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      </> : <p className="muted">Conecte a conta do Mercado Livre em Configurações → Integrações para as vendas entrarem sozinhas.</p>}
    </form>
  );
}
