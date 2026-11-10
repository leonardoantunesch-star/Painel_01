import { pgSchema, serial, text, integer, boolean, timestamp, date, jsonb, index, uniqueIndex, customType } from 'drizzle-orm/pg-core';

const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' });

export const eder = pgSchema('eder');

// Valores em dinheiro sempre em centavos (inteiro), para não ter erro de arredondamento.

export const usuarios = eder.table('usuarios', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  email: text('email').notNull(),
  senhaHash: text('senha_hash').notNull(),
  papel: text('papel', { enum: ['dono', 'financeiro', 'atendimento'] }).notNull(),
  ativo: boolean('ativo').notNull().default(true),
  trocarSenha: boolean('trocar_senha').notNull().default(true),
  comissao: integer('comissao').notNull().default(0), // em décimos de por cento: 35 = 3,5%
  whatsapp: text('whatsapp'), // número autorizado a usar o assistente do dono pelo WhatsApp (só dígitos, com 55)
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('usuarios_email_ix').on(t.email)]).enableRLS();

export const tentativas = eder.table('tentativas', {
  id: serial('id').primaryKey(),
  chave: text('chave').notNull(),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('tentativas_chave_ix').on(t.chave, t.em)]).enableRLS();

export const clientes = eder.table('clientes', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  telefone: text('telefone'),
  email: text('email'),
  cidade: text('cidade'),
  exemplo: boolean('exemplo').notNull().default(false),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const produtos = eder.table('produtos', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull(),
  nome: text('nome').notNull(),
  categoria: text('categoria').notNull(),
  descricao: text('descricao').notNull().default(''),
  preco: integer('preco').notNull(),
  precoPromo: integer('preco_promo'),
  cores: jsonb('cores').$type<string[]>().notNull().default([]),
  estoque: jsonb('estoque').$type<Record<string, number>>().notNull().default({}),
  estoqueMinimo: integer('estoque_minimo').notNull().default(2),
  custo: integer('custo'), // custo médio por peça, atualizado a cada compra registrada
  imagem: text('imagem'),
  ativo: boolean('ativo').notNull().default(true),
  destaque: boolean('destaque').notNull().default(false),
  exemplo: boolean('exemplo').notNull().default(false),
}, (t) => [uniqueIndex('produtos_slug_ix').on(t.slug)]).enableRLS();

export type ItemPedido = { produtoId: number; nome: string; tamanho: string; cor?: string; qtd: number; preco: number };

export const pedidos = eder.table('pedidos', {
  id: serial('id').primaryKey(),
  codigo: text('codigo').notNull(),
  clienteId: integer('cliente_id').references(() => clientes.id),
  canal: text('canal', { enum: ['loja', 'whatsapp', 'balcao', 'maquininha', 'marketplace'] }).notNull(),
  itens: jsonb('itens').$type<ItemPedido[]>().notNull(),
  total: integer('total').notNull(),
  checkout: jsonb('checkout').$type<{ subtotal: number; descontoPix: number; frete: number; cep?: string; servico?: string; dias?: number; chave: string; hash: string; cartaoUrl?: string }>(),
  pagamento: text('pagamento', { enum: ['pix', 'cartao', 'dinheiro', 'crediario'] }).notNull(),
  status: text('status', { enum: ['aguardando', 'pago', 'enviado', 'entregue', 'cancelado'] }).notNull().default('aguardando'),
  entrega: text('entrega', { enum: ['retirada', 'entrega'] }).notNull().default('retirada'),
  endereco: text('endereco'),
  prazoEntrega: date('prazo_entrega'),
  entregueEm: date('entregue_em'),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  pagoEm: timestamp('pago_em', { withTimezone: true }),
  vendedorId: integer('vendedor_id').references(() => usuarios.id),
  externoId: text('externo_id'), // id na maquininha, marketplace ou Mercado Pago (evita importar duas vezes)
  pix: jsonb('pix').$type<{ pagamentoId: string; qr: string; qrBase64: string; expira: string }>(),
}, (t) => [uniqueIndex('pedidos_externo_ix').on(t.canal, t.externoId), uniqueIndex('pedidos_codigo_ix').on(t.codigo), index('pedidos_criado_ix').on(t.criadoEm)]).enableRLS();

// Caixa: tudo o que entrou ou saiu de dinheiro de fato.
export const lancamentos = eder.table('lancamentos', {
  id: serial('id').primaryKey(),
  tipo: text('tipo', { enum: ['entrada', 'saida'] }).notNull(),
  categoria: text('categoria').notNull(),
  descricao: text('descricao').notNull(),
  valor: integer('valor').notNull(),
  data: date('data').notNull(),
  pedidoId: integer('pedido_id').references(() => pedidos.id),
  contaId: integer('conta_id'),
  criadoPor: integer('criado_por').references(() => usuarios.id),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('lancamentos_data_ix').on(t.data)]).enableRLS();

export type RascunhoCobranca = { etapa: string; whatsapp: string; emailAssunto: string; emailTexto: string; em: string };
export type RegistroCobranca = { em: string; canal: 'whatsapp' | 'email'; etapa: string; por: string };

// Contas a pagar (fornecedores, aluguel...) e a receber (crediário, pedidos a prazo).
export const contas = eder.table('contas', {
  id: serial('id').primaryKey(),
  tipo: text('tipo', { enum: ['pagar', 'receber'] }).notNull(),
  clienteId: integer('cliente_id').references(() => clientes.id),
  fornecedor: text('fornecedor'),
  descricao: text('descricao').notNull(),
  categoria: text('categoria').notNull().default('Outros'),
  valor: integer('valor').notNull(),
  vencimento: date('vencimento').notNull(),
  pagoEm: date('pago_em'),
  pedidoId: integer('pedido_id').references(() => pedidos.id),
  compraId: integer('compra_id'),
  cobrancas: jsonb('cobrancas').$type<RegistroCobranca[]>().notNull().default([]),
  rascunho: jsonb('rascunho').$type<RascunhoCobranca>(),
  pix: jsonb('pix').$type<{ pagamentoId: string; qr: string; qrBase64: string; expira: string }>(), // Pix gerado pela área do cliente // mensagens escritas pela IA (Cowork) para a etapa atual da régua
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('contas_venc_ix').on(t.tipo, t.vencimento)]).enableRLS();

export type Observacao = { tipo: 'positivo' | 'negativo'; tema: string; trecho: string };
export type Mensagem = typeof mensagens.$inferSelect;
export type Analise = { observacoes: Observacao[]; tom: 'furioso' | 'confuso' | 'elogio' | 'neutro'; fonte: 'ia' | 'regras'; analisadoEm: string };

// Central de clientes: mensagens de todos os canais.
export const mensagens = eder.table('mensagens', {
  id: serial('id').primaryKey(),
  canal: text('canal', { enum: ['avaliacao', 'email', 'pesquisa', 'whatsapp', 'site'] }).notNull(),
  clienteId: integer('cliente_id').references(() => clientes.id),
  autorNome: text('autor_nome').notNull(),
  autorContato: text('autor_contato'),
  texto: text('texto').notNull(),
  nota: integer('nota'),
  pedidoId: integer('pedido_id').references(() => pedidos.id),
  status: text('status', { enum: ['nova', 'respondida', 'arquivada'] }).notNull().default('nova'),
  analise: jsonb('analise').$type<Analise>(),
  sugestao: text('sugestao'), // resposta sugerida pela IA (Cowork), já pronta quando o atendimento abrir
  resposta: text('resposta'),
  recebidaEm: timestamp('recebida_em', { withTimezone: true }).notNull().defaultNow(),
  respondidaEm: timestamp('respondida_em', { withTimezone: true }),
  externoId: text('externo_id'), // id da mensagem no WhatsApp
}, (t) => [uniqueIndex('mensagens_externo_ix').on(t.externoId), index('mensagens_recebida_ix').on(t.recebidaEm)]).enableRLS();

export const resumos = eder.table('resumos', {
  id: serial('id').primaryKey(),
  tipo: text('tipo', { enum: ['semana', 'mes'] }).notNull(),
  periodo: text('periodo').notNull(),
  texto: text('texto').notNull(),
  fonte: text('fonte', { enum: ['ia', 'regras'] }).notNull(),
  criadoPor: integer('criado_por').references(() => usuarios.id),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

// Limite de envios da loja (checkout e opinião), por IP, sem guardar o IP em texto.
export const limites = eder.table('limites', {
  id: serial('id').primaryKey(),
  chave: text('chave').notNull(),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('limites_chave_ix').on(t.chave, t.em)]).enableRLS();

export const config = eder.table('config', {
  chave: text('chave').primaryKey(),
  valor: jsonb('valor').notNull(),
}).enableRLS();

// Pedidos feitos à IA pelo painel e respondidos pela tarefa agendada do Cowork (assinatura Claude).
export const perguntas = eder.table('perguntas', {
  id: serial('id').primaryKey(),
  tipo: text('tipo', { enum: ['pergunta', 'resumo'] }).notNull().default('pergunta'),
  texto: text('texto').notNull(),
  resposta: text('resposta'),
  feitaPor: integer('feita_por').references(() => usuarios.id),
  feitaEm: timestamp('feita_em', { withTimezone: true }).notNull().defaultNow(),
  respondidaEm: timestamp('respondida_em', { withTimezone: true }),
}).enableRLS();

// Fotos dos produtos, guardadas no próprio banco em WebP (cabe bem para lojas com algumas centenas de peças).
export const imagens = eder.table('imagens', {
  id: serial('id').primaryKey(),
  produtoId: integer('produto_id').notNull().references(() => produtos.id, { onDelete: 'cascade' }),
  ordem: integer('ordem').notNull().default(0),
  largura: integer('largura').notNull(),
  altura: integer('altura').notNull(),
  dados: bytea('dados').notNull(),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('imagens_produto_ix').on(t.produtoId, t.ordem)]).enableRLS();

// Comissões pagas por pessoa e mês (o valor do mês é calculado pelas vendas).
export const comissoes = eder.table('comissoes', {
  id: serial('id').primaryKey(),
  usuarioId: integer('usuario_id').notNull().references(() => usuarios.id),
  mes: text('mes').notNull(),
  vendas: integer('vendas').notNull(),
  valor: integer('valor').notNull(),
  pagoEm: date('pago_em').notNull(),
  lancamentoId: integer('lancamento_id').references(() => lancamentos.id),
}, (t) => [uniqueIndex('comissoes_mes_ix').on(t.usuarioId, t.mes)]).enableRLS();

// Linhas importadas de extratos (maquininha e marketplaces), para não importar duas vezes.
export const importacoes = eder.table('importacoes', {
  id: serial('id').primaryKey(),
  origem: text('origem').notNull(),
  arquivo: text('arquivo').notNull(),
  linhas: integer('linhas').notNull(),
  novas: integer('novas').notNull(),
  feitaPor: integer('feita_por').references(() => usuarios.id),
  feitaEm: timestamp('feita_em', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

// Códigos de acesso da área do cliente (enviados pelo WhatsApp). Só o hash do código é guardado.
export const acessos = eder.table('acessos', {
  id: serial('id').primaryKey(),
  clienteId: integer('cliente_id').notNull().references(() => clientes.id, { onDelete: 'cascade' }),
  codigoHash: text('codigo_hash').notNull(),
  tentativas: integer('tentativas').notNull().default(0),
  expira: timestamp('expira', { withTimezone: true }).notNull(),
  usado: boolean('usado').notNull().default(false),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('acessos_cliente_ix').on(t.clienteId, t.criadoEm)]).enableRLS();


// Fornecedores e compras de mercadoria: a compra soma no estoque, recalcula o custo médio e gera as contas a pagar.
export const fornecedores = eder.table('fornecedores', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  contato: text('contato'),
  whatsapp: text('whatsapp'),
  prazoDias: integer('prazo_dias').notNull().default(30),
  obs: text('obs'),
  ativo: boolean('ativo').notNull().default(true),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export type ItemCompra = { produtoId: number; nome: string; tamanho: string; qtd: number; custo: number };
export const compras = eder.table('compras', {
  id: serial('id').primaryKey(),
  fornecedorId: integer('fornecedor_id').notNull().references(() => fornecedores.id),
  data: date('data').notNull(),
  nota: text('nota'), // número da nota fiscal, se houver
  itens: jsonb('itens').$type<ItemCompra[]>().notNull(),
  total: integer('total').notNull(),
  parcelas: integer('parcelas').notNull().default(1),
  criadoPor: integer('criado_por').references(() => usuarios.id),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('compras_data_ix').on(t.data)]).enableRLS();

// Metas de venda do mês. usuarioId 0 = meta da loja inteira.
export const metas = eder.table('metas', {
  id: serial('id').primaryKey(),
  mes: text('mes').notNull(),
  usuarioId: integer('usuario_id').notNull().default(0),
  valor: integer('valor').notNull(),
}, (t) => [uniqueIndex('metas_mes_ix').on(t.mes, t.usuarioId)]).enableRLS();

// Relatórios automáticos enviados (semanal e mensal), com o PDF guardado para o link de download.
export const relatorios = eder.table('relatorios', {
  id: serial('id').primaryKey(),
  tipo: text('tipo', { enum: ['semana', 'mes'] }).notNull(),
  periodo: text('periodo').notNull(),
  texto: text('texto').notNull(),
  pdf: bytea('pdf'),
  enviadoPara: jsonb('enviado_para').$type<{ nome: string; ok: boolean; erro?: string }[]>().notNull().default([]),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('relatorios_periodo_ix').on(t.tipo, t.periodo)]).enableRLS();

// Entradas e baixas de estoque feitas à mão (fora de compras e vendas comuns), com motivo e quem fez.
export const movimentos = eder.table('movimentos', {
  id: serial('id').primaryKey(),
  produtoId: integer('produto_id').notNull().references(() => produtos.id, { onDelete: 'cascade' }),
  tamanho: text('tamanho').notNull(),
  qtd: integer('qtd').notNull(),
  tipo: text('tipo', { enum: ['entrada', 'baixa'] }).notNull(),
  motivo: text('motivo').notNull(),
  obs: text('obs'),
  valor: integer('valor'),
  pedidoId: integer('pedido_id').references(() => pedidos.id),
  usuarioId: integer('usuario_id').references(() => usuarios.id),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('movimentos_criado_ix').on(t.criadoEm)]).enableRLS();
