import Link from 'next/link';
import { exigir } from '@/lib/auth';
import { db, usuarios, ml } from '@eder/db';
import { conexaoML } from '@/lib/mercadolivre';
import { modeloRelatorio } from '@/lib/relatorios';
import { asc } from 'drizzle-orm';
import { loja } from '@/lib/dados';
import { iaLigada, statusCowork } from '@/lib/ia';
import { waEnvio, waModeloCobranca } from '@/lib/whatsapp';
import { FormLoja, FormUsuario } from './forms';
import { alternarAtivo, salvarWhatsapp, desconectarMLAcao } from './actions';
import { definirPercentual } from '../comissoes/actions';

export const metadata = { title: 'Configurações' };
const PAPEL = { dono: 'Dono', financeiro: 'Financeiro', atendimento: 'Atendimento' };

const AVISO_ML: Record<string, [string, string]> = {
  ok: ['ok', 'Mercado Livre conectado. As vendas pagas passam a entrar todo dia; para trazer as antigas, use Pedidos → Importar extrato.'],
  erro: ['warn', 'Não foi possível conectar o Mercado Livre. Tente de novo; se repetir, confira ML_CLIENT_ID, ML_CLIENT_SECRET e ML_REDIRECT_URI.'],
  'sem-config': ['warn', 'Falta configurar o aplicativo do Mercado Livre no painel (ML_CLIENT_ID, ML_CLIENT_SECRET e ML_REDIRECT_URI).'],
};

export default async function Config({ searchParams }: { searchParams: Promise<{ ml?: string }> }) {
  const eu = await exigir('config');
  const avisoML = AVISO_ML[(await searchParams).ml ?? ''];
  const [l, us, cw, cml] = await Promise.all([loja(), db.select().from(usuarios).orderBy(asc(usuarios.id)), statusCowork(), conexaoML()]);
  return (
    <>
      {avisoML && <div className={`alerta ${avisoML[0] === 'ok' ? 'info' : 'warn'}`} role="status">{avisoML[1]}</div>}
      <div className="top"><div><h1>Configurações</h1><p>Dados da loja, pessoas com acesso ao painel e integrações.</p></div><Link className="btn line" href="/senha">Trocar minha senha</Link></div>
      <section className="card" style={{ marginBottom: 16 }}><h2>Dados da loja</h2><FormLoja l={l} /></section>
      <section className="card" style={{ marginBottom: 16 }}><h2>Pessoas com acesso</h2>
        <div className="tbl-wrap" style={{ marginBottom: 14 }}><table><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th>Comissão</th><th>Assistente no WhatsApp</th><th><span className="sr">Ação</span></th></tr></thead><tbody>
          {us.map((u) => <tr key={u.id}><td>{u.nome}</td><td>{u.email}</td><td>{PAPEL[u.papel]}</td><td>{u.ativo ? <span className="tag ok">Ativo</span> : <span className="tag n">Desativado</span>}{u.trocarSenha && u.ativo && <> <span className="tag warn">Senha provisória</span></>}</td>
            <td><form action={definirPercentual} className="row" style={{ gap: 6 }}><input type="hidden" name="id" value={u.id} /><label className="sr" htmlFor={`pct-${u.id}`}>Comissão de {u.nome} em %</label><input id={`pct-${u.id}`} name="pct" defaultValue={(u.comissao / 10).toLocaleString('pt-BR')} inputMode="decimal" style={{ width: 70, minHeight: 34 }} /><span>%</span><button className="btn line sm" aria-label={`Salvar comissão de ${u.nome}`}>Salvar</button></form></td>
            <td>{u.papel === 'atendimento' ? <span className="muted">Só dono e financeiro</span> : <form action={salvarWhatsapp} className="row" style={{ gap: 6 }}><input type="hidden" name="id" value={u.id} /><label className="sr" htmlFor={`wa-${u.id}`}>WhatsApp de {u.nome} para o assistente</label><input id={`wa-${u.id}`} name="whatsapp" defaultValue={u.whatsapp ?? ''} inputMode="tel" placeholder="37 99999-9999" style={{ width: 150, minHeight: 34 }} /><button className="btn line sm" aria-label={`Salvar WhatsApp de ${u.nome}`}>Salvar</button></form>}</td>
            <td>{u.id !== eu.id && <form action={alternarAtivo}><input type="hidden" name="id" value={u.id} /><button className="btn line sm">{u.ativo ? 'Desativar' : 'Reativar'}</button></form>}</td></tr>)}
        </tbody></table></div>
        <h3 style={{ marginBottom: 8 }}>Nova pessoa</h3><FormUsuario />
      </section>
      <section className="card"><h2>Integrações</h2><ul className="list">
        <li><strong>IA pela assinatura Claude (Cowork):</strong> {cw.ativo ? <span className="tag ok">Ativa</span> : <span className="tag n">{cw.ultima ? 'Parada' : 'Ainda não rodou'}</span>} <span className="muted">{cw.ultima ? `Última rodada: ${new Date(cw.ultima).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}. ` : ''}Tarefa agendada no Cowork que lê o banco e deixa análises, respostas e cobranças prontas.</span></li>
        <li><strong>IA pela API (Anthropic, opcional):</strong> {iaLigada ? <span className="tag ok">Ligada</span> : <span className="tag n">Desligada</span>} <span className="muted">Variável ANTHROPIC_API_KEY na Vercel. Sem ela, o painel usa textos automáticos.</span></li>
        <li><strong>WhatsApp Business (API oficial):</strong> {waEnvio() ? <span className="tag ok">Ligado</span> : <span className="tag n">Desligado</span>} <span className="muted">Recebe as mensagens na central e responde em até 24 h. Cobrança por modelo aprovado: {waModeloCobranca() ? <strong>{waModeloCobranca()}</strong> : 'não configurado'}. Variáveis WA_TOKEN, WA_PHONE_ID, WA_APP_SECRET, WA_VERIFY_TOKEN e WA_TEMPLATE_COBRANCA.</span></li>
        <li><strong>Pix com baixa automática (Mercado Pago):</strong> <span className="muted">Configurado no projeto da loja (MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET e SITE_URL). Pagamentos aprovados entram no caixa sozinhos.</span></li>
        <li><strong>Mercado Livre:</strong> {cml ? <><span className="tag ok">Conectado{cml.apelido ? ` · ${cml.apelido}` : ''}</span> <span className="muted">Vendas pagas entram todo dia com a tarifa. </span><form action={desconectarMLAcao} style={{ display: 'inline' }}><button className="btn line sm">Desconectar</button></form></> : ml.mlConfigurado() ? <a className="btn sm" href="/api/ml/conectar">Conectar conta do Mercado Livre</a> : <span className="muted">Crie o aplicativo em developers.mercadolivre.com.br e coloque ML_CLIENT_ID, ML_CLIENT_SECRET e ML_REDIRECT_URI no painel.</span>}</li>
        <li><strong>Relatórios no WhatsApp:</strong> {modeloRelatorio() ? <span className="tag ok">Modelo {modeloRelatorio()}</span> : <span className="tag n">Sem modelo</span>} <span className="muted">Semanal (segunda) e mensal (dia 1), com PDF. Liga e desliga em IA e diretoria → Relatório. Variáveis WA_TEMPLATE_RELATORIO e CRON_SECRET.</span></li>
        <li><strong>Outras maquininhas e marketplaces (Stone, Cielo, PagBank, Shopee...):</strong> <span className="muted">Importação de extrato em CSV em Pedidos → Importar extrato. A integração direta depende de acesso comercial à API de cada empresa.</span></li>
      </ul></section>
    </>
  );
}
