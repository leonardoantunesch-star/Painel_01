// Dados de exemplo da Eder Modas (clientes, pedidos, caixa e mensagens fictícios).
// Só roda com o banco vazio. Uso: DATABASE_URL=... npm run db:seed
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from './client';
import * as t from './schema';
import { addDias, hoje } from './core/util';
import { sql } from 'drizzle-orm';

let s = 42; const rnd = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const entre = (a: number, b: number) => Math.round(a + rnd() * (b - a));

async function main() {
  const [{ n }] = (await db.execute(sql`select count(*)::int as n from eder.usuarios`)) as unknown as { n: number }[];
  if (n > 0) { console.log('Banco já tem dados. Nada foi feito.'); process.exit(0); }
  const H = hoje();

  // Usuários do painel, com senha aleatória (aparece uma vez aqui; troque no primeiro acesso)
  const senha = () => randomBytes(9).toString('base64url');
  const users = [
    { nome: process.env.SEED_SO_USUARIOS === '1' ? 'Dono' : 'Dono (exemplo)', email: process.env.SEED_EMAIL_DONO || 'dono@edermodas.exemplo', papel: 'dono' as const },
    { nome: 'Financeiro (exemplo)', email: 'financeiro@edermodas.exemplo', papel: 'financeiro' as const },
    { nome: 'Atendimento (exemplo)', email: 'atendimento@edermodas.exemplo', papel: 'atendimento' as const },
  ];
  for (const u of process.env.SEED_SO_USUARIOS === '1' ? users.slice(0, 1) : users) { const p = process.env.SEED_SENHA || senha(); await db.insert(t.usuarios).values({ ...u, senhaHash: await bcrypt.hash(p, 11) }); console.log(`Painel: ${u.email}  senha: ${p}`); }

  await db.insert(t.config).values([
    { chave: 'loja', valor: { nome: 'Eder Modas', whatsapp: '', pix: '', email: '', cidade: 'Itaúna, MG', instagram: '' } },
  ]);
  if (process.env.SEED_SO_USUARIOS === '1') { console.log('Só usuários e configuração criados (sem dados de exemplo).'); process.exit(0); }

  // Produtos
  const P = [
    ['Camiseta básica algodão', 'Camisetas', 5990, null, ['Branco', 'Preto', 'Verde-oliva'], 'camiseta'],
    ['Camiseta estampada', 'Camisetas', 7990, 6490, ['Off-white', 'Preto'], 'camiseta'],
    ['Calça jeans reta', 'Calças', 18990, null, ['Azul médio', 'Azul escuro'], 'calca'],
    ['Calça alfaiataria', 'Calças', 21990, 17990, ['Bege', 'Preto'], 'calca'],
    ['Camisa social slim', 'Camisas', 15990, null, ['Branco', 'Azul-claro'], 'camisa'],
    ['Camisa polo piquet', 'Camisas', 11990, 9990, ['Marinho', 'Verde-musgo'], 'camiseta'],
    ['Calça sarja chino', 'Calças', 17990, null, ['Cáqui', 'Grafite'], 'calca'],
    ['Jaqueta jeans', 'Jaquetas', 24990, null, ['Azul claro'], 'jaqueta'],
    ['Jaqueta corta-vento', 'Jaquetas', 19990, null, ['Preto', 'Grafite'], 'jaqueta'],
    ['Camisa linho', 'Camisas', 16990, null, ['Branco', 'Areia'], 'camisa'],
    ['Bermuda sarja', 'Bermudas', 10990, 8990, ['Cáqui', 'Marinho'], 'bermuda'],
    ['Cinto couro', 'Acessórios', 7990, null, ['Marrom', 'Preto'], 'cinto'],
  ] as const;
  const prods = await db.insert(t.produtos).values(P.map(([nome, categoria, preco, promo, cores, img], i) => ({
    slug: nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-'),
    nome: nome + ' (exemplo)', categoria, preco, precoPromo: promo, cores: [...cores],
    estoque: (categoria === 'Acessórios' ? { U: entre(0, 8) } : categoria === 'Calças' || categoria === 'Bermudas' ? { '38': entre(0, 5), '40': entre(1, 8), '42': entre(1, 8), '44': entre(0, 6), '46': entre(0, 3) } : { P: entre(0, 6), M: entre(1, 9), G: entre(0, 7), GG: entre(0, 4) }) as Record<string, number>,
    imagem: `/produtos/${img}.svg`, destaque: i % 3 === 0, exemplo: true,
    descricao: 'Produto de exemplo. Troque pelas peças reais no painel.',
  }))).returning();

  // Clientes com perfis de pagamento diferentes (para a cobrança e a previsão)
  const nomes = ['André Rocha', 'Bruno Teixeira', 'Carlos Mendes', 'Daniel Fonseca', 'Eduardo Lima', 'Felipe Castro', 'Gabriel Nunes', 'Hugo Duarte', 'Igor Pires', 'Juliana Prado', 'Lucas Lopes', 'Leandro Souza', 'Marcos Campos', 'Nelson Reis', 'Otávio Moura', 'Paulo Alves', 'Rafael Gomes', 'Sérgio Melo', 'Tiago Ramos', 'Vanessa Cunha', 'Wesley Barros', 'Vitor Freitas', 'Alexandre Martins', 'Caio Rezende', 'Diego Vieira', 'Matheus Moraes', 'Fábio Antunes', 'Gustavo Pinto', 'Henrique Faria', 'Ricardo Costa'];
  const perfis = ['pontual', 'pontual', 'pontual', 'pontual', 'as-vezes', 'as-vezes', 'piorando', 'piorando', 'piorando', 'atrasa'];
  const clientes = await db.insert(t.clientes).values(nomes.map((n, i) => ({ nome: n + ' (exemplo)', telefone: null, cidade: pick(['Itaúna', 'Itaúna', 'Itaúna', 'Itatiaiuçu', 'Pará de Minas', 'Divinópolis']), exemplo: true, email: null }))).returning();
  const perfil = new Map(clientes.map((c, i) => [c.id, perfis[i % perfis.length]]));

  // Pedidos dos últimos 180 dias
  let cod = 1000;
  for (let d = 180; d >= 0; d--) {
    const data = addDias(H, -d); const dow = new Date(data + 'T12:00:00Z').getUTCDay(); if (dow === 0) continue;
    const qtd = entre(1, dow === 6 ? 7 : 4) + (d < 40 ? 0 : 1);
    for (let k = 0; k < qtd; k++) {
      const cli = rnd() < 0.7 ? pick(clientes) : null;
      const n = entre(1, 3); const itens = Array.from({ length: n }, () => { const p = pick(prods); const tam = Object.keys(p.estoque)[0] === 'U' ? 'U' : pick(Object.keys(p.estoque).filter((k) => k !== 'GG' && k !== '46')); return { produtoId: p.id, nome: p.nome, tamanho: tam, cor: p.cores[0], qtd: 1, preco: p.precoPromo ?? p.preco }; });
      const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
      const crediario = cli && rnd() < 0.3;
      const canal = pick(['balcao', 'balcao', 'maquininha', 'whatsapp', 'loja', 'marketplace'] as const);
      const pagamento = crediario ? 'crediario' as const : canal === 'loja' ? 'pix' as const : pick(['pix', 'cartao', 'dinheiro'] as const);
      const entregaDias = canal === 'loja' || canal === 'whatsapp' || canal === 'marketplace' ? entre(2, 4) : 0;
      const atrasoEntrega = entregaDias && rnd() < (d < 45 ? 0.35 : 0.12) ? entre(2, 8) : 0;
      const [ped] = await db.insert(t.pedidos).values({
        codigo: 'EM' + cod++, clienteId: cli?.id ?? null, canal, itens, total, pagamento,
        status: d > 5 ? 'entregue' : d > 1 ? 'enviado' : 'pago', entrega: entregaDias ? 'entrega' : 'retirada',
        prazoEntrega: entregaDias ? addDias(data, entregaDias) : null, entregueEm: d > 5 ? addDias(data, entregaDias + atrasoEntrega) : null,
        criadoEm: new Date(data + 'T' + String(entre(9, 19)).padStart(2, '0') + ':00:00-03:00'), pagoEm: crediario ? null : new Date(data + 'T12:00:00-03:00'),
      }).returning();
      if (!crediario) { await db.insert(t.lancamentos).values({ tipo: 'entrada', categoria: 'Vendas', descricao: `Pedido ${ped.codigo}`, valor: total, data, pedidoId: ped.id }); continue; }
      // Crediário em 3 parcelas mensais
      const parc = Math.round(total / 3);
      for (let p = 1; p <= 3; p++) {
        const venc = addDias(data, 30 * p); const pf = perfil.get(cli!.id)!;
        const recente = venc > addDias(H, -75);
        let atraso = pf === 'pontual' ? entre(-2, 1) : pf === 'as-vezes' ? (rnd() < 0.4 ? entre(3, 9) : 0) : pf === 'piorando' ? (recente ? entre(6, 14) : entre(-1, 1)) : entre(8, 35);
        const pagoEm = addDias(venc, Math.max(atraso, -3));
        const pago = pagoEm <= H && !(pf === 'atrasa' && rnd() < 0.5);
        const [conta] = await db.insert(t.contas).values({ tipo: 'receber', clienteId: cli!.id, descricao: `Crediário ${ped.codigo} · parcela ${p}/3`, categoria: 'Crediário', valor: parc, vencimento: venc, pagoEm: pago ? pagoEm : null, pedidoId: ped.id }).returning();
        if (pago) await db.insert(t.lancamentos).values({ tipo: 'entrada', categoria: 'Crediário', descricao: `${conta.descricao}`, valor: parc, data: pagoEm, contaId: conta.id });
      }
    }
  }

  // Despesas: fixas (com conta) e do dia a dia (sem conta)
  for (let m = -6; m <= 3; m++) {
    const base = addDias(H.slice(0, 8) + '10', m * 30).slice(0, 8);
    const fixas = [['Aluguel da loja', 'Aluguel', 280000, '05'], ['Energia', 'Contas da loja', entre(32000, 46000), '12'], ['Internet e telefone', 'Contas da loja', 18990, '15'], ['Salários', 'Equipe', 360000, '05'], ['Fornecedor: Confecção Minas (exemplo)', 'Mercadoria', entre(500000, 900000), '20'], ['Contador', 'Serviços', 45000, '10']] as const;
    for (const [desc, cat, valor, dia] of fixas) {
      const venc = base + dia; const pago = venc < H;
      const [c] = await db.insert(t.contas).values({ tipo: 'pagar', fornecedor: desc, descricao: desc, categoria: cat, valor, vencimento: venc, pagoEm: pago ? venc : null }).returning();
      if (pago) await db.insert(t.lancamentos).values({ tipo: 'saida', categoria: cat, descricao: desc, valor, data: venc, contaId: c.id });
    }
  }
  for (let d = 84; d >= 1; d -= 3) await db.insert(t.lancamentos).values({ tipo: 'saida', categoria: pick(['Embalagens', 'Frete', 'Marketing', 'Manutenção']), descricao: 'Gasto do dia a dia (exemplo)', valor: entre(4000, 26000), data: addDias(H, -d) });

  // Mensagens da central de clientes
  const M: [t.Mensagem['canal'], string, number | null][] = [
    ['avaliacao', 'A entrega foi rápida, mas veio faltando o cinto e ninguém respondeu no suporte.', 2],
    ['whatsapp', 'ABSURDO!!! Comprei a calça e veio rasgada na costura, nunca mais compro aí. Vou no Procon', null],
    ['site', 'Não entendi como faço a troca do tamanho, onde eu mando a peça?', null],
    ['avaliacao', 'Gostei muito da camisa social, tecido ótimo e chegou antes do prazo!', 5],
    ['pesquisa', 'Demorou 12 dias pra chegar e a polo ficou apertada no ombro', 3],
    ['email', 'Bom dia. Paguei o Pix ontem e o pedido ainda aparece como aguardando pagamento. Podem verificar?', null],
    ['avaliacao', 'Atendimento muito atencioso, a vendedora me ajudou a escolher o tamanho certo. Recomendo!', 5],
    ['whatsapp', 'O pedido está atrasado já faz uma semana e ninguém me responde. Que descaso', null],
    ['pesquisa', 'Peça bonita mas o tecido desbotou na primeira lavagem', 2],
    ['avaliacao', 'Entrega demorou, mas o atendimento resolveu rápido. Gostei da camisa.', 4],
    ['site', 'Vocês têm a calça alfaiataria no tamanho 46? Não achei no site', null],
    ['email', 'Veio a jaqueta na cor errada, pedi preta e chegou grafite.', null],
    ['avaliacao', 'Péssimo. Atrasou a entrega e ainda veio faltando a bermuda do pedido.', 1],
    ['pesquisa', 'Tudo certinho, chegou rápido e a peça é muito boa.', 5],
    ['whatsapp', 'Oi! Queria saber se dá pra parcelar no crediário de novo, como faço?', null],
    ['avaliacao', 'Preço bom e qualidade ótima. Voltarei a comprar.', 5],
    ['pesquisa', 'O frete ficou caro e a entrega atrasou 5 dias.', 3],
    ['site', 'Comprei uma calça chino 42 e ficou grande, quero trocar pela 40. Ninguém respondeu meu e-mail.', null],
    ['avaliacao', 'A costura da bermuda abriu na segunda vez que usei. Decepcionado.', 2],
    ['email', 'Parabéns pelo atendimento no WhatsApp, foram super rápidos.', null],
    ['pesquisa', 'Entrega atrasada de novo. Segunda vez que acontece.', 2],
    ['whatsapp', 'Recebi certinho, obrigado!', null],
  ];
  for (let i = 0; i < M.length; i++) {
    const [canal, texto, nota] = M[i]; const cli = pick(clientes); const horas = entre(1, 24 * 50) * (i < 8 ? 0.15 : 1);
    const respondida = i >= 8 && rnd() < 0.6;
    await db.insert(t.mensagens).values({ canal, texto, nota, clienteId: cli.id, autorNome: cli.nome, recebidaEm: new Date(Date.now() - horas * 36e5), status: respondida ? 'respondida' : 'nova', respondidaEm: respondida ? new Date(Date.now() - horas * 36e5 + 6 * 36e5) : null, resposta: respondida ? 'Resposta registrada (exemplo).' : null });
  }
  console.log('Dados de exemplo criados.');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
