# Eder Modas · loja online + painel de gestão

Feito pela ChromaSync. Dois sites separados que usam o mesmo banco de dados:

| Pasta | O que é | Quem usa |
|---|---|---|
| `apps/loja` | Loja online: vitrine, produto, sacola, pedido pelo WhatsApp, "Deixe sua opinião", trocas e privacidade | Clientes |
| `apps/painel` | Painel: pedidos, produtos e estoque, caixa e previsão, cobrança, central de clientes, IA e diretoria | Dono e equipe |
| `packages/db` | Banco de dados (tabelas, cálculos de risco, previsão, régua de cobrança, leitura de mensagens) | Os dois |

Tecnologia: Next.js 16, React 19, Drizzle ORM, PostgreSQL (Supabase), IA da Anthropic (opcional).

## Como publicar

### 1. Banco de dados (Supabase): já feito
- No projeto Supabase `eylazhxrmxfnedcgefhe`, o schema `eder` já foi criado com as 20 tabelas. O schema `public` (outro sistema) não foi tocado.
- Todas as tabelas têm RLS ligado e nenhuma permissão para `anon` e `authenticated`: a API pública do Supabase não enxerga nada. O painel e a loja conectam pelo servidor, como `postgres`.
- Já existe o primeiro acesso ao painel (papel dono), com senha provisória. O painel pede uma senha nova no primeiro login. Crie em Configurações o acesso do dono da loja e das outras pessoas.
- O que falta: a **string de conexão** para a variável `DATABASE_URL`. Em Supabase → **Connect** → **Transaction pooler** (porta 6543), copie a URL e troque `[YOUR-PASSWORD]` pela senha do banco. A senha não aparece para ninguém além de você; se não lembrar, gere outra em Project Settings → Database (isso derruba o outro sistema até ele receber a senha nova, então combine antes).
- Para mudanças futuras de tabela: `DATABASE_URL_DIRETA="url do session pooler" npm run db:push`. O schema declara o RLS, então o push não o desliga.

### 2. Vercel (dois projetos, mesmo repositório)

| Projeto | Root Directory | Variáveis |
|---|---|---|
| eder-modas-loja | `apps/loja` | `DATABASE_URL`, `LIMITE_SAL` (texto aleatório), `LOJA_PUBLICADA=1` (só quando os produtos reais estiverem cadastrados), `SITE_URL` (endereço da loja), `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET` (Pix, opcional), `CLIENTE_SECRET` (64 caracteres aleatórios, área do cliente), `WA_TOKEN`, `WA_PHONE_ID` e `WA_TEMPLATE_CODIGO` (código de acesso pelo WhatsApp) |
| eder-modas-painel | `apps/painel` | `DATABASE_URL`, `SESSION_SECRET` (64 caracteres aleatórios), `CRON_SECRET` (32+ caracteres aleatórios, relatórios e Mercado Livre diários), `TOKENS_KEY` (64 caracteres aleatórios, cifra os tokens de integração), `ANTHROPIC_API_KEY` e `ANTHROPIC_MODEL` (opcionais), `WA_TOKEN`, `WA_PHONE_ID`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `WA_TEMPLATE_COBRANCA` e `WA_TEMPLATE_RELATORIO` (WhatsApp Business, opcionais), `MP_ACCESS_TOKEN` (buscar vendas do Mercado Pago, opcional), `ML_CLIENT_ID`, `ML_CLIENT_SECRET` e `ML_REDIRECT_URI` (Mercado Livre, opcional) |

**Passo a passo (5 minutos):**
1. No GitHub (conta `leonardoantunesch-star`, já ligada à Vercel), crie um repositório **privado** chamado `eder-modas`.
2. Na pasta do projeto, rode: `git remote add origin https://github.com/leonardoantunesch-star/eder-modas.git` e `git push -u origin main` (o repositório local já vem com o primeiro commit).
3. Na Vercel, **Add New → Project**, importe `eder-modas` duas vezes: uma com Root Directory `apps/loja` e outra com `apps/painel`, colocando as variáveis da tabela.
4. O cron dos relatórios já está em `apps/painel/vercel.json` (todo dia às 8h07 de Brasília) e a Vercel o liga sozinha no deploy.

- Framework: Next.js. Sem build command especial.
- Gere o `SESSION_SECRET` com `openssl rand -hex 32`.
- Domínios sugeridos: `edermodas.com.br` para a loja e `painel.edermodas.com.br` para o painel.

### 3. IA pela assinatura Claude (Cowork)
A IA do painel roda como **tarefa agendada no Cowork**, usando a sua assinatura Claude, sem chave de API.

**Como funciona:**
- A tarefa entra no banco pelo conector do Supabase.
- Ela deixa prontos:
  - a leitura das mensagens;
  - as respostas sugeridas;
  - os textos de cobrança de cada faixa da régua;
  - as respostas às perguntas do dono;
  - os resumos da diretoria (toda segunda-feira e quando alguém pede no painel).
- Não envia nada aos clientes: tudo fica como rascunho.

**Já está ativa:** a tarefa agendada "IA do painel Eder Modas" foi criada no Cowork com o texto de `docs/cowork-ia.md`. Roda às 7h41, 10h41, 13h41, 16h41, 19h41 e 22h41 (Brasília), com aprovação automática. A rodada das 7h41 vem antes dos relatórios das 8h, para a análise da IA entrar no PDF. Para mudar o horário ou pausar, abra a tarefa na lista de tarefas agendadas do Claude.

**O que muda em relação à IA ao vivo:**
- **Pedidos fora de hora:** o que é pedido entre uma rodada e outra fica "Na fila" e é respondido na rodada seguinte. Enquanto isso, o painel mostra a resposta automática por regras.
- **Uso da assinatura:** cada rodada consome o uso da sua assinatura.

**Alternativa ao vivo:** coloque `ANTHROPIC_API_KEY` no projeto do painel. Ela é cobrada por uso, à parte da assinatura. Com a chave, o painel responde na hora.

## Testar no computador
```
cp apps/painel/.env.example apps/painel/.env.local   # preencha DATABASE_URL e SESSION_SECRET
cp apps/loja/.env.example apps/loja/.env.local
npm run dev:loja     # http://localhost:3001
npm run dev:painel   # http://localhost:3002
```

## Perfis do painel
| Perfil | Acesso |
|---|---|
| **Dono** | Tudo |
| **Financeiro** | Visão geral, pedidos, caixa e cobrança |
| **Atendimento** | Visão geral, pedidos (sem confirmar pagamento) e central de clientes |

## Etapa 2: o que entrou

| Função | Onde | Como funciona |
|---|---|---|
| Fotos reais dos produtos | Painel → Produtos e estoque | Até 8 fotos por peça, tiradas do celular ou do computador. Elas são giradas e reduzidas, convertidas para WebP e guardadas no próprio banco. Os dados de localização da câmera são descartados. A loja mostra as fotos no lugar das ilustrações. |
| Nova venda (balcão ou WhatsApp) | Painel → Pedidos → Nova venda | Registra o vendedor, baixa o estoque, aceita desconto e lança no caixa (ou cria as parcelas do crediário). |
| Comissões | Painel → Comissões | O percentual de cada pessoa fica em Configurações. A comissão do mês é calculada pelas vendas da pessoa. "Registrar pagamento" lança a saída no caixa uma única vez. |
| Pix automático | Loja, ao finalizar o pedido | Com Mercado Pago configurado, o cliente informa o e-mail e recebe o QR Code e o copia e cola, válidos por 30 minutos. O aviso do Mercado Pago tem a assinatura conferida e o pagamento é consultado na API. Aprovado, o pedido vira "pago", entra no caixa e a tela do cliente atualiza sozinha. |
| WhatsApp Business | Painel → Central de clientes e Cobrança | As mensagens recebidas no número da loja entram na central. A resposta sai direto pelo WhatsApp quando foi enviada há menos de 24 horas. A cobrança usa o modelo aprovado pela Meta. |
| Maquininha e marketplaces | Painel → Pedidos → Importar extrato | Importação do extrato em CSV: o sistema lembra as colunas de cada origem, ignora vendas já importadas e lança as taxas como saída. |

### Pix (Mercado Pago)
1. No Mercado Pago (Seu negócio → Configurações → Credenciais), copie o Access Token de produção para `MP_ACCESS_TOKEN`.
2. Em "Webhooks", cadastre o endereço `https://<endereço-da-loja>/api/mp/webhook`, com o evento Pagamentos.
3. Copie a assinatura secreta para `MP_WEBHOOK_SECRET`.
4. Coloque `SITE_URL` com o endereço da loja.

Pedidos com Pix vencido continuam "Aguardando pagamento" e seguram o estoque. Cancele no painel para devolver as peças.

### WhatsApp Business (API oficial da Meta)
1. No Meta for Developers, crie o app do tipo Business e adicione o produto WhatsApp com o número da loja.
2. Copie o token permanente para `WA_TOKEN` e o Phone number ID para `WA_PHONE_ID`. O App Secret vai em `WA_APP_SECRET`.
3. Em Webhook, use o endereço `https://<endereço-do-painel>/api/whatsapp/webhook` e escolha um texto qualquer como token de verificação, que vai em `WA_VERIFY_TOKEN`. Assine o campo `messages`.
4. Crie o modelo de mensagem para a cobrança e coloque o nome dele em `WA_TEMPLATE_COBRANCA`:
   - categoria: Utilidade;
   - idioma: pt_BR;
   - nome sugerido: `cobranca_parcela`;
   - texto sugerido: "Olá, {{1}}! Lembrete da Eder Modas: a parcela de {{2}} com vencimento em {{3}} está em aberto. Se já pagou, pode desconsiderar. Qualquer dúvida, é só responder esta mensagem."

A Meta cobra por conversa iniciada pela empresa (modelos). Responder dentro de 24 horas costuma ser gratuito; confira a tabela atual da Meta.

## Etapa 3: o que entrou

| Função | Onde | Como funciona |
|---|---|---|
| Assistente do dono no WhatsApp | Configurações → coluna "Assistente no WhatsApp" | O dono (ou o financeiro) cadastra o próprio número e manda a pergunta para o WhatsApp da loja, por exemplo "quanto vendi hoje?" ou "quem está me devendo?". A resposta chega com os números do painel. Mandar "resumo" traz o resumo da semana. Mensagens de outros números continuam indo para a central. |
| Área do cliente | Loja → Minha conta | Sem senha: o cliente informa o WhatsApp das compras e recebe um código de 6 números. O código vale 10 minutos, aceita até 5 tentativas e é guardado só como hash. Depois do login, o cliente vê pedidos e parcelas, paga a parcela com Pix e a baixa é automática. A mensagem é a mesma para número cadastrado ou não, para não revelar quem é cliente. |
| Vendas do Mercado Pago | Pedidos → Importar extrato → "Buscar vendas agora" | Busca na API do Mercado Pago as vendas aprovadas da maquininha Point e dos links de pagamento, com as taxas. Não duplica e ignora o que já entrou pela loja. |
| Programa de desktop | `apps/desktop` | Programa para Windows que abre o painel numa janela própria, com ícone e uma única janela aberta. Avisa de pedido novo e de mensagem urgente com notificação do Windows. Links do WhatsApp abrem no navegador, e as fotos e os extratos podem ser arrastados para dentro do painel. |

### Código de acesso pelo WhatsApp (área do cliente)
Na Meta, crie um modelo e coloque o nome dele em `WA_TEMPLATE_CODIGO` no projeto da loja.
- **Categoria:** Autenticação.
- **Idioma:** pt_BR.
- **Nome sugerido:** `codigo_acesso`.
- **Botão:** "Copiar código".

Sem esse modelo, a página "Minha conta" avisa que a área ainda não está disponível.

### Programa de desktop (Windows)
O programa abre o painel numa janela própria, com ícone na barra de tarefas e na área de trabalho, avisos do Windows e links do WhatsApp e de e-mail abrindo no navegador.

**Instalar:** abra `Painel-Eder-Modas-Instalador-1.0.0.exe`. A instalação é por usuário (não pede senha de administrador) e cria os atalhos.
- O instalador ainda não tem assinatura digital. Na primeira vez, o Windows pode mostrar "O Windows protegeu o computador": clique em **Mais informações → Executar assim mesmo**.
- Na primeira abertura, o programa pede o **endereço do painel** (ex.: `https://painel.edermodas.com.br`). Ele confere se o endereço é mesmo o painel e guarda no computador. Para mudar depois: menu **Painel → Trocar endereço do painel**.

**Como funciona:**
- Avisos do Windows a cada minuto: mensagem nova, Pix pago, conta vencendo.
- "Baixar PDF" e planilhas vão para a pasta Downloads e abrem sozinhos.
- Sem internet, aparece uma tela com "Tentar de novo".
- Abrir o programa de novo só traz a janela para a frente. A posição e o tamanho da janela ficam salvos.
- Segurança: as páginas não têm acesso ao computador; câmera, microfone e localização ficam bloqueados; o programa só navega no endereço do painel.

**Gerar uma versão nova do instalador:** no GitHub, em Actions → "Programa de desktop" → Run workflow (ou criando a tag `desktop-v1.0.1`). No computador: `npm install` e `npm run instalador -w @eder/desktop` (no Windows não precisa de mais nada).

### Celular
O painel e a loja podem ser instalados no celular como app. No Chrome (Android): menu ⋮ → **Instalar app**. No iPhone (Safari): Compartilhar → **Adicionar à Tela de Início**. Abre em tela cheia, com o ícone da Eder Modas.

## Etapa 4: o que entrou
- **Compras e fornecedores** (`/compras`): cadastro de fornecedores com prazo de pagamento. A compra soma no estoque (aceita tamanho novo, como 38 ou 44), recalcula o **custo médio** de cada peça e vira **contas a pagar** (em até 12 parcelas) ou saída no caixa, se já foi paga.
- **Metas** (`/metas`): meta do mês para a loja e para cada vendedor, com barra de progresso, quanto falta por dia e se está no ritmo. Só o dono define; o financeiro acompanha.
- **Curva ABC** (`/analise`): classes A, B e C pelo faturamento (30, 90 ou 180 dias), alerta de classe A acabando, **produtos parados** há 60 dias ou mais, quantos dias o estoque dura e **margem** (depois que o custo é conhecido).
- **Relatórios automáticos no WhatsApp**: toda segunda às 8h, o resumo da semana anterior; todo dia 1, o PDF do mês anterior (com curva ABC, parados e a análise da IA). Vão com o PDF anexo para o dono que tiver WhatsApp cadastrado. Liga e desliga, e envio de teste, em IA e diretoria → Relatório. Todos os PDFs ficam para baixar no painel.
- **Mercado Livre**: o dono conecta a conta em Configurações (OAuth oficial, com PKCE). As vendas pagas entram todo dia como pedidos de marketplace, com entrada no caixa e a **tarifa do Mercado Livre** como saída. Se o SKU do anúncio for o endereço do produto na loja (ex.: `camisa-social-slim`), o estoque baixa sozinho. Os tokens ficam **cifrados** no banco (AES-256-GCM).
- A busca do Mercado Pago agora **pula as vendas do Mercado Livre** (que também passam pelo Mercado Pago), para não contar duas vezes.

### Relatórios: modelo do WhatsApp
Mensagem fora da conversa só sai por modelo aprovado pela Meta. Crie no WhatsApp Manager um modelo (categoria Utilidade, português do Brasil) com:
- **Cabeçalho:** Documento.
- **Corpo:** `Relatório da Eder Modas ({{1}}). Vendas: {{2}}. Resultado do caixa: {{3}}. O PDF completo está anexo.`
Coloque o nome do modelo em `WA_TEMPLATE_RELATORIO`. O PDF é enviado como mídia para a Meta, sem link público.

### Mercado Livre: como ligar
1. Em developers.mercadolivre.com.br, crie um aplicativo. Em "URI de redirect", coloque `https://ENDERECO-DO-PAINEL/api/ml/retorno`.
2. No projeto do painel, coloque `ML_CLIENT_ID`, `ML_CLIENT_SECRET` e `ML_REDIRECT_URI` (a mesma URI).
3. Em Configurações → Integrações, clique em **Conectar conta do Mercado Livre** e autorize.

### Outras maquininhas e marketplaces
Stone, Cielo, PagBank e Shopee têm API, mas o acesso depende de cadastro comercial com cada empresa (credenciais de parceiro ou loja). Quando a loja tiver esse acesso, o conector segue o mesmo modelo do Mercado Livre. Até lá, as vendas entram pelo extrato em CSV (Pedidos → Importar extrato).

## O que fica para as próximas etapas
- API direta de Stone, Cielo, PagBank ou Shopee, quando a loja tiver o acesso comercial. Hoje elas entram por CSV.
- Mercado Livre: perguntas dos compradores na Central de clientes e resposta pelo painel.
- Assinatura digital do instalador do Windows.

## Marca
- A logo da Eder Modas foi redesenhada em vetor a partir da original. As letras usam Bitter 800 e "FOR MAN" usa Montserrat; as duas fontes têm licença OFL e foram convertidas em contorno.
- **Logo completa** (EDER ✕ MODAS / FOR MAN): cabeçalho e rodapé da loja no computador, barra lateral e login do painel, PDFs dos relatórios e página impressa do relatório.
- **Monograma** (E + M com a flecha cruzando): cabeçalho da loja no celular, ícone da aba, ícone do celular e ícone do programa de desktop.
- Arquivos em `apps/loja/public/marca/` (`logo.svg`, `mono.svg`, `icone.svg`, `icone-512.png`). No código: `components/Marca.tsx` (`LogoCompleta` e `Monograma`, que seguem a cor do texto).
- Catálogo de exemplo trocado para moda masculina, com calças e bermudas numeradas (38 a 46). Os tamanhos aparecem sempre em ordem (P, M, G, GG, depois os números).
