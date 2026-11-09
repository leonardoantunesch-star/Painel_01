'use client';
import { useActionState } from 'react';
import { novoLancamento, novaConta } from './actions';

const hojeBR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

export function FormLancamento() {
  const [st, acao, pend] = useActionState(novoLancamento, { erro: '', ok: '', v: {} as Record<string, string> });
  return (
    <form action={acao} className="grid" style={{ gap: 10 }} aria-labelledby="h-novo-l" key={st.ok + st.erro}>
      <h3 id="h-novo-l">Novo lançamento</h3>
      <div className="grid g2" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="l-tipo">Tipo</label><select id="l-tipo" name="tipo" defaultValue={st.v?.tipo}><option value="entrada">Entrada</option><option value="saida">Saída</option></select></div>
        <div className="field"><label htmlFor="l-valor">Valor (R$)</label><input id="l-valor" name="valor" defaultValue={st.v?.valor} inputMode="decimal" placeholder="150,00" required /></div>
        <div className="field"><label htmlFor="l-cat">Categoria</label><input id="l-cat" name="categoria" defaultValue={st.v?.categoria} list="cats" required /></div>
        <div className="field"><label htmlFor="l-data">Data</label><input id="l-data" name="data" type="date" defaultValue={st.v?.data ?? hojeBR()} required /></div>
      </div>
      <div className="field"><label htmlFor="l-desc">Descrição</label><input id="l-desc" name="descricao" defaultValue={st.v?.descricao} maxLength={120} required /></div>
      <datalist id="cats">{['Vendas', 'Crediário', 'Mercadoria', 'Aluguel', 'Equipe', 'Contas da loja', 'Frete', 'Embalagens', 'Marketing', 'Serviços', 'Impostos', 'Outros'].map((c) => <option key={c} value={c} />)}</datalist>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      <button className="btn" disabled={pend}>Registrar</button>
    </form>
  );
}

export function FormConta({ clientes }: { clientes: { id: number; nome: string }[] }) {
  const [st, acao, pend] = useActionState(novaConta, { erro: '', ok: '', v: {} as Record<string, string> });
  return (
    <form action={acao} className="grid" style={{ gap: 10 }} aria-labelledby="h-nova-c" key={st.ok + st.erro}>
      <h3 id="h-nova-c">Nova conta a pagar ou a receber</h3>
      <div className="grid g2" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="c-tipo">Tipo</label><select id="c-tipo" name="tipo" defaultValue={st.v?.tipo}><option value="pagar">A pagar</option><option value="receber">A receber</option></select></div>
        <div className="field"><label htmlFor="c-valor">Valor (R$)</label><input id="c-valor" name="valor" defaultValue={st.v?.valor} inputMode="decimal" placeholder="300,00" required /></div>
        <div className="field"><label htmlFor="c-venc">Vencimento</label><input id="c-venc" name="vencimento" defaultValue={st.v?.vencimento} type="date" required /></div>
        <div className="field"><label htmlFor="c-cat">Categoria</label><input id="c-cat" name="categoria" defaultValue={st.v?.categoria} list="cats" required /></div>
      </div>
      <div className="field"><label htmlFor="c-desc">Descrição ou fornecedor</label><input id="c-desc" name="descricao" defaultValue={st.v?.descricao} maxLength={120} required /></div>
      <div className="field"><label htmlFor="c-cli">Cliente (só para contas a receber)</label><select id="c-cli" name="clienteId" defaultValue={st.v?.clienteId}><option value="">Nenhum</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
      {st.erro && <p className="err" role="alert">{st.erro}</p>}{st.ok && <p className="up" role="status">{st.ok}</p>}
      <button className="btn" disabled={pend}>Cadastrar conta</button>
    </form>
  );
}
