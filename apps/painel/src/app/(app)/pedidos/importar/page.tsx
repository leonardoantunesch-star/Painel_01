import { AbasVendas } from '../abas';
import { exigir } from '@/lib/auth';
import { db, importacoes } from '@eder/db';
import { desc } from 'drizzle-orm';
import { Importar, SincronizarMP, SincronizarML } from './form';
import { conexaoML } from '@/lib/mercadolivre';
import { mp } from '@eder/db';

export const metadata = { title: 'Importar extrato' };
export default async function Pagina() {
  const u = await exigir('importar');
  const c = await conexaoML();
  const hs = await db.select().from(importacoes).orderBy(desc(importacoes.feitaEm)).limit(10);
  return (
    <>
      <div className="top"><div><h1>Vendas</h1><p>Traga as vendas da maquininha e dos marketplaces para o mesmo caixa. Exporte o extrato em CSV no app ou site deles e envie aqui.</p></div></div>
      <AbasVendas atual="importar" papel={u.papel} />
      <SincronizarMP ligado={mp.mpLigado()} />
      <SincronizarML conectado={!!c} apelido={c?.apelido ?? ''} ultima={c?.ultimaSync ? c.ultimaSync.split('-').reverse().join('/') : ''} />
      <Importar />
      {hs.length > 0 && <section className="card" style={{ marginTop: 16 }}><h2>Últimas importações</h2><div className="tbl-wrap"><table><thead><tr><th>Quando</th><th>Origem</th><th>Arquivo</th><th className="num">Linhas</th><th className="num">Novas</th></tr></thead><tbody>{hs.map((h) => <tr key={h.id}><td>{h.feitaEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</td><td>{h.origem}</td><td>{h.arquivo}</td><td className="num">{h.linhas}</td><td className="num">{h.novas}</td></tr>)}</tbody></table></div></section>}
    </>
  );
}
