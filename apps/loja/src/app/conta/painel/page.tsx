import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db, pedidos, contas, brl, dataBR, hoje, mp } from '@eder/db';
import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { clienteAtual } from '@/lib/cliente';
import { loja } from '@/lib/dados';
import { sair } from '../actions';
import { PagarParcela, EmailPix } from './parcela';
import { addDias } from '@eder/db';

export const metadata = { title: 'Minha conta', robots: { index: false } };
const ST: Record<string, string> = { aguardando: 'Aguardando pagamento', pago: 'Pago', enviado: 'A caminho', entregue: 'Entregue', cancelado: 'Cancelado' };

export default async function Painel() {
  const c = await clienteAtual(); if (!c) redirect('/conta');
  const [ps, abertas, l] = await Promise.all([
    db.select().from(pedidos).where(eq(pedidos.clienteId, c.id)).orderBy(desc(pedidos.criadoEm)).limit(30),
    db.select().from(contas).where(and(eq(contas.clienteId, c.id), eq(contas.tipo, 'receber'), isNull(contas.pagoEm))).orderBy(asc(contas.vencimento)),
    loja(),
  ]);
  const H = hoje();
  const wa = l.whatsapp ? `https://wa.me/55${l.whatsapp.replace(/\D/g, '').replace(/^55/, '')}` : '';
  const podePagar = mp.pixLigado() && !!c.email;
  const Linha = ({ p }: { p: (typeof abertas)[0] }) => (
    <li style={{ borderTop: '1px solid var(--line)', paddingTop: 12, display: 'grid', gap: 10 }}>
      <p className="row" style={{ justifyContent: 'space-between' }}><span><strong>{p.descricao}</strong><br /><span className="small">Vence em {dataBR(p.vencimento)}{p.vencimento < H ? ' · vencida' : ''}</span></span><strong className="preco">{brl(p.valor)}</strong></p>
      {podePagar ? <PagarParcela id={p.id} rotulo={`${p.descricao}, ${brl(p.valor)}`} /> : !mp.pixLigado() && wa ? <a className="btn line" href={wa} target="_blank" rel="noopener" style={{ justifySelf: 'start' }}>Combinar o pagamento no WhatsApp</a> : null}
    </li>);
  const nome = c.nome.replace(' (exemplo)', '').split(' ')[0];
  return (
    <div className="wrap" style={{ padding: '32px 0 80px', display: 'grid', gap: 28 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><h1 style={{ fontSize: 'clamp(30px,4vw,44px)' }}>Olá, {nome}</h1><form action={sair}><button className="btn line">Sair</button></form></div>
      <section aria-labelledby="h-parc" className="box"><h2 id="h-parc" style={{ fontSize: 32, marginBottom: 12 }}>Parcelas em aberto</h2>
        {abertas.length === 0 ? <p>Nenhuma parcela em aberto.</p> : <>
          <p style={{ marginBottom: 12 }}>Total em aberto: <strong className="preco">{brl(abertas.reduce((s, x) => s + x.valor, 0))}</strong>{abertas.some((x) => x.vencimento < H) && <> · vencido: <strong className="preco">{brl(abertas.filter((x) => x.vencimento < H).reduce((s, x) => s + x.valor, 0))}</strong></>}</p>
          {mp.pixLigado() && !c.email && <div style={{ marginBottom: 16 }}><EmailPix /></div>}
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 14 }}>{abertas.filter((p) => p.vencimento <= addDias(H, 31)).map((p) => <Linha key={p.id} p={p} />)}</ul>
          {abertas.some((p) => p.vencimento > addDias(H, 31)) && <details style={{ marginTop: 14 }}><summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Ver as {abertas.filter((p) => p.vencimento > addDias(H, 31)).length} parcelas dos próximos meses</summary>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 14 }}>{abertas.filter((p) => p.vencimento > addDias(H, 31)).map((p) => <Linha key={p.id} p={p} />)}</ul></details>}
        </>}
      </section>
      <section aria-labelledby="h-ped" className="box"><h2 id="h-ped" style={{ fontSize: 32, marginBottom: 12 }}>Seus pedidos</h2>
        {ps.length === 0 ? <p>Você ainda não tem pedidos. <Link href="/#produtos">Ver as peças</Link></p> : <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>{ps.map((p) => (
          <li key={p.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}><p className="row" style={{ justifyContent: 'space-between' }}><strong>{p.codigo}</strong><span className="tag">{ST[p.status]}</span></p>
            <p className="small">{p.criadoEm.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} · {p.itens.map((i) => `${i.qtd}x ${i.nome}${i.tamanho !== '-' ? ` (${i.tamanho})` : ''}`).join(', ')} · {brl(p.total)}</p></li>))}</ul>}
      </section>
      <section aria-labelledby="h-dados" className="box"><h2 id="h-dados" style={{ fontSize: 32, marginBottom: 12 }}>Seus dados</h2>
        <p>Nome: {c.nome}<br />WhatsApp: {c.telefone}{c.email && <><br />E-mail: {c.email}</>}</p>
        <p className="small" style={{ marginTop: 10 }}>Para corrigir ou apagar seus dados, {wa ? <a href={wa} target="_blank" rel="noopener">fale com a loja no WhatsApp</a> : 'fale com a loja'}. Veja a <Link href="/privacidade">política de privacidade</Link>.</p>
      </section>
    </div>
  );
}
