import { exigir } from '@/lib/auth';
import { base, nomesClientes } from '@/lib/dados';
import { brl, dataBR, hoje, ETAPAS, etapaDe, difDias } from '@eder/db';
import { Gerar } from './gerar';
import { baixar } from '../caixa/actions';

export const metadata = { title: 'Cobrança' };
const NIVEL = { alto: ['bad', 'Risco alto'], medio: ['warn', 'Risco médio'], baixo: ['ok', 'Risco baixo'] } as const;

export default async function Cobranca({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  await exigir('cobranca');
  const { filtro = 'abertos' } = await searchParams;
  const { receber, riscos } = await base(); const nomes = await nomesClientes(); const H = hoje();
  const abertas = receber.filter((c) => !c.pagoEm);
  const vencidas = abertas.filter((c) => c.vencimento < H);
  let lista = riscos.filter((r) => r.emAberto > 0);
  if (filtro === 'atrasando') lista = riscos.filter((r) => r.piorando);
  if (filtro === 'alto') lista = riscos.filter((r) => r.nivel === 'alto');
  const porEtapa = ETAPAS.map((e) => ({ e, n: abertas.filter((c) => etapaDe(c.vencimento)?.id === e.id).length }));
  return (
    <>
      <div className="top"><div><h1>Cobrança</h1><p>Quem está atrasando, quem pode começar a atrasar e a mensagem certa para cada caso.</p></div></div>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card kpi"><div className="k">Total vencido</div><div className="v down">{brl(vencidas.reduce((s, c) => s + c.valor, 0))}</div><div className="s">{vencidas.length} parcelas</div></div>
        <div className="card kpi"><div className="k">Clientes em atraso</div><div className="v">{new Set(vencidas.map((c) => c.clienteId)).size}</div></div>
        <div className="card kpi"><div className="k">Começando a atrasar</div><div className="v">{riscos.filter((r) => r.piorando).length}</div><div className="s">pagavam em dia e pioraram</div></div>
        <div className="card kpi"><div className="k">A receber (em dia)</div><div className="v">{brl(abertas.filter((c) => c.vencimento >= H).reduce((s, c) => s + c.valor, 0))}</div></div>
      </div>
      <section className="card" style={{ marginBottom: 16 }} aria-labelledby="h-regua"><h2 id="h-regua">Régua de cobrança</h2>
        <p className="muted" style={{ marginBottom: 10 }}>Cada faixa de atraso recebe um tom diferente: quem atrasou 2 dias não recebe o mesmo texto de quem atrasou 30. Sem ameaças e sem expor o cliente.</p>
        <div className="grid g4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>{porEtapa.map(({ e, n }) => <div key={e.id} style={{ borderTop: '3px solid var(--accent)', paddingTop: 8 }}><strong>{e.nome}</strong><p className="muted">{e.tom}</p><p><strong>{n}</strong> parcela{n === 1 ? '' : 's'}</p></div>)}</div>
      </section>
      <nav className="filtros" aria-label="Filtrar clientes">
        {[['abertos', 'Com valor em aberto'], ['alto', 'Risco alto'], ['atrasando', 'Começando a atrasar']].map(([k, n]) => <a key={k} className={`btn sm ${filtro === k ? '' : 'line'}`} href={`/cobranca?filtro=${k}`} aria-current={filtro === k ? 'page' : undefined}>{n}</a>)}
      </nav>
      <ul className="list">
        {lista.length === 0 && <li className="card muted">Nenhum cliente neste filtro.</li>}
        {lista.map((r) => {
          const cli = nomes.get(r.clienteId); const todas = abertas.filter((c) => c.clienteId === r.clienteId).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
          const minhas = todas.filter((c) => etapaDe(c.vencimento) || c.vencimento < H); const futuras = todas.filter((c) => !minhas.includes(c));
          const [cls, rot] = NIVEL[r.nivel];
          return (
            <li key={r.clienteId} className="card">
              <div className="card-h"><div><h2 style={{ fontSize: 16 }}>{cli?.nome}</h2><p className="muted">{r.motivo}</p></div>
                <div className="row" style={{ alignItems: 'center' }}><span className={`tag ${cls}`}>{rot} · {r.score}</span>{r.piorando && <span className="tag warn">Começando a atrasar</span>}</div></div>
              <p className="muted" style={{ marginBottom: 8 }}>Em aberto {brl(r.emAberto)} · vencido {brl(r.vencido)}{r.mediaRecente !== null && ` · atraso médio recente ${Math.round(r.mediaRecente)} dias`}{r.mediaHistorica !== null && ` (antes ${Math.round(r.mediaHistorica)})`}</p>
              <div className="tbl-wrap"><table><thead><tr><th>Parcela</th><th>Vencimento</th><th className="num">Valor</th><th>Etapa</th><th>Mensagem</th><th><span className="sr">Baixa</span></th></tr></thead><tbody>
                {minhas.map((c) => { const et = etapaDe(c.vencimento); const d = difDias(H, c.vencimento); return (
                  <tr key={c.id}><td>{c.descricao}{c.cobrancas.length > 0 && <><br /><span className="muted">Última cobrança: {new Date(c.cobrancas.at(-1)!.em).toLocaleDateString('pt-BR')} por {c.cobrancas.at(-1)!.canal === 'whatsapp' ? 'WhatsApp' : 'e-mail'}</span></>}</td>
                    <td>{dataBR(c.vencimento)}{d > 0 && <><br /><span className="tag bad">{d} {d === 1 ? 'dia' : 'dias'}</span></>}</td><td className="num">{brl(c.valor)}</td>
                    <td>{et ? et.nome : <span className="muted">Ainda não</span>}</td>
                    <td style={{ minWidth: 240 }}>{et ? <Gerar id={c.id} rotulo={`${cli?.nome}, ${c.descricao}`} /> : <span className="muted">Vence em {-d} dias</span>}</td>
                    <td><form action={baixar}><input type="hidden" name="id" value={c.id} /><button className="btn line sm" aria-label={`Dar baixa: ${c.descricao}`}>Dar baixa</button></form></td></tr>); })}
              </tbody></table></div>
              {futuras.length > 0 && <p className="muted" style={{ marginTop: 8 }}>Mais {futuras.length} parcela{futuras.length === 1 ? '' : 's'} a vencer ({brl(futuras.reduce((s, c) => s + c.valor, 0))}), a próxima em {dataBR(futuras[0].vencimento)}.</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
