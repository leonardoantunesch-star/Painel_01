# Eder Modas — revisão 4

## Estado da ativação local — 10/11/2026

O arquivo `apps/loja/.env.local` foi criado na pasta revisada, preservando quaisquer valores existentes. Ele não é incluído nos ZIPs.

Configurado localmente:
- Segredo de assinatura das cotações de frete e sal dos limites de acesso, ambos aleatórios.
- Mercado Pago e Melhor Envio em modo de testes.
- CEP de origem 35680-030 e contato eder.modas@yahoo.com.br, conforme o cadastro público da loja. Confirmar se a expedição utiliza outro endereço ou contato.

Ainda faltam valores reais de `DATABASE_URL`, `SITE_URL`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` e `MELHOR_ENVIO_TOKEN`. Preencher diretamente no `.env.local`, sem enviar credenciais em mensagens. Também faltam os pesos e medidas reais em `apps/loja/config/embalagens.json`.

A migração está pronta, mas não foi executada: nenhuma conexão de banco está disponível. Não foram feitas cobranças, compras de etiquetas nem publicação. A configuração local não altera automaticamente as variáveis na Vercel.

## Revisão visual 5

- Topo fixo com somente “5% OFF em compras no PIX” e “Revendedor oficial Heel Clothing”. Heel Clothing sublinhado leva a https://www.heelclothing.com.br/.
- Aviso de loja em montagem transferido para o final da página, mantendo a identificação do ambiente de exemplo.
- Capa substituída por duas fotografias da loja com texto sobreposto e tratamento de contraste. No celular, uma fotografia ocupa a capa. O vídeo não aparece mais na abertura.
- Destaques sem setas, com largura ampliada e seis peças visíveis no computador. Rolagem por toque mantida em telas menores.
- Estilos preservados, com animação de 1,1 segundo e interrupção por toque ou rolagem manual. Preferência de movimento reduzido preservada.
- Rodapé com cinco colunas brancas, faixa de Instagram e base cinza com marca, links e crédito da ChromaSync, conforme a organização da referência. Não foram copiados selos, dados empresariais ou redes sociais de outra empresa.
- TypeScript: zero diagnósticos. Simulações da home, catálogo, categorias, busca, ofertas e WhatsApp passaram. A revisão visual no navegador continua pendente.
- Regras e pendências de ativação do checkout da revisão 4 continuam válidas. A pasta original Painel_01 não foi alterada por esta revisão.

## Revisão visual 6

- Acrescentados arquivos vetoriais locais para Mastercard, Visa, Pix, Mercado Pago, Correios e Sedex no rodapé. Nenhum arquivo de marca da Eder Modas foi alterado.
- Cadeado com a indicação “Conexão protegida — HTTPS · dados criptografados”, renderizado somente quando a página está aberta via HTTPS. Não é um selo emitido por certificadora nem uma garantia de segurança de toda a loja. A verificação é do protocolo usado pelo navegador.
- Não foram incluídas imagens de PAC ou Jadlog. Os ícones são informativos; não mudam os serviços habilitados na conta do Melhor Envio.
- Checagem de tipos passou. Validação de renderização no navegador e ativação do HTTPS na hospedagem continuam pendentes.

## Revisão visual 7

- Topo atualizado com as três mensagens solicitadas, sem rotação, incluindo entrega nacional e frete grátis acima de R$ 350.
- Acrescentados arquivos vetoriais locais para Mastercard, Visa, Pix, Mercado Pago, Correios e Sedex no rodapé. Nenhum arquivo de marca da Eder Modas foi alterado.
- Cadeado com a indicação “Conexão protegida — HTTPS · dados criptografados”, renderizado somente quando a página está aberta via HTTPS. Não é um selo emitido por certificadora nem uma garantia de segurança de toda a loja. A verificação é do protocolo usado pelo navegador.
- Não foram incluídas imagens de PAC ou Jadlog. Os ícones são informativos; não mudam os serviços habilitados na conta do Melhor Envio.
- Checagem de tipos passou. Validação de renderização no navegador e ativação do HTTPS na hospedagem continuam pendentes.

## Revisão visual 8

- SIGA A GENTE com ícone quadrado do Instagram e ENTRE EM CONTATO com ícone quadrado do WhatsApp, ambos com links e rótulos acessíveis.
- Links inferiores: COMPRE AGORA, DESCUBRA MAIS, AJUDA & CONTATO, SERVIÇO CLIENTE e SITE INSTITUCIONAL, em negrito com chevron à esquerda.
- SITE INSTITUCIONAL abre a nova página /sobre, com apresentação da Eder Modas e contatos.
- Capa ampliada para ocupar a altura da tela abaixo do cabeçalho. Enquadramento azul ampliado em 10% e reposicionado para aproximar o tamanho e a altura do modelo na foto rosa. Saturação ajustada por CSS nas duas fotos; pixels originais preservados.
- TypeScript e simulações de navegação passaram; aparência ainda depende de revisão no navegador.

## Revisão visual 10

- Menu superior com abertura ampla por categoria: navegação lateral e até três fotografias de produtos ativos, com nomes e links reais. Novidades e ofertas seguem os dados do catálogo.
- Abre por passagem do mouse ou clique e aceita teclado. Fecha por Escape, botão de fechar, clique no fundo ou navegação; Escape devolve o foco ao botão de abertura.
- Menu móvel com categorias expansíveis e fotos de modelos; foco limitado aos elementos visíveis da gaveta.
- Capa mantém a frase aprovada VISTA SUA PRESENÇA. e o botão EXPLORE A COLEÇÃO.
- TypeScript: zero diagnósticos. Revisão de interação no navegador ainda pendente. A configuração do checkout e suas pendências continuam as descritas abaixo.

## Revisão visual 11

- Contato reorganizado em CHAT, horários seg-sex 09h às 18h / sáb 09h às 13h / Exceto Feriados, telefone próprio da Eder Modas, horários repetidos, e-mail e localizador.
- Serviços: Promoções, Devoluções gratuitas, Status do pedido e Pagamento seguro. Bandeiras existentes mantidas, em cinza, duas por linha; envios Correios e Sedex também em cinza.
- Sobre a gente contém somente links reais da Eder Modas, com selo HTTPS condicional e acesso institucional. Títulos, alinhamentos, espaçamentos e ações inferiores uniformizados.
- Devoluções gratuitas para compras online solicitadas em até sete dias após o recebimento, com instrução de contato para logística reversa antes da postagem.
- Prévia de dois blocos editoriais criada separadamente: ESTILO PARA O DIA A DIA e PRONTO PARA SAIR. A prévia não foi inserida automaticamente no site; depende da escolha das imagens.
- TypeScript e verificações de navegação passaram; revisão visual no navegador permanece pendente.

## Revisão visual 12

- Cinco chamadas inferiores do rodapé com maior destaque: 13px, peso 800, preto puro, caixa alta, alinhamento uniforme e chevron fino à esquerda, conforme a referência. Links e destinos preservados.

## Revisão 13 — avisos em ciclo e login do painel

- As três mensagens do topo da loja aparecem uma por vez, com cinco segundos por mensagem, transição suave e ciclo contínuo. Link Heel Clothing mantido. O ciclo pausa com mouse ou foco; movimento reduzido desativa a troca automática, mantendo o botão de avanço manual.
- Painel: cookie de sessão sem Max-Age, token limitado a uma hora e novo nome de cookie para invalidar os acessos anteriores. Uma nova abertura/recarregamento de documento exige login. Navegação interna continua funcionando após autenticação.
- Um ingresso de até 30 segundos permite a navegação imediatamente após o login; ele é consumido na primeira resposta ou na confirmação de entrada. Retorno de página pelo cache de navegação redireciona para login.
- Formulário solicita autocomplete desativado. Navegadores e gerenciadores de senhas podem ignorar essa indicação; senhas já gravadas devem ser removidas no navegador.
- Pedidos: a listagem não consulta a coluna checkout, que não é utilizada nessa tela. Isso evita depender dessa coluna nova enquanto a migração da loja estiver pendente. Outros recursos de checkout ainda exigem a migração documentada.
- Página de erro de pedidos em português, com nova tentativa, login e código para correlacionar nos logs.
- Checagem de tipos da loja e dos módulos de autenticação passou. Testes com assinatura JWT real verificaram cookies, validade, reabertura, navegação interna, token inválido e logout.
- O erro da hospedagem não pôde ser confirmado por logs de produção. A dependência da coluna nova foi corrigida, mas outras causas de servidor/banco exigem os logs da Vercel. Não houve publicação nem alterações no banco real.

## Revisão 14 — estabilidade do menu

- Removido o fechamento imediato ao sair do botão de categoria. O menu aguarda 300 ms para permitir a passagem pelo espaço até o painel e cancela o fechamento ao entrar nele.
- Ao sair para o fundo, o menu fecha após o intervalo. Clique no fundo, botão fechar, navegação e Escape continuam disponíveis.
- Clique no botão da categoria mantém o menu aberto, inclusive depois da abertura por hover.
- Checagem de tipos e teste da sequência de passagem do mouse executados. A interação visual no navegador continua pendente.

## Visual

- Cabeçalho preto, marca original à esquerda, categorias ao lado e ações à direita, conforme a referência Serafine.
- Capa com vídeo vertical da própria loja, no lugar da foto e das bordas bege. O arquivo de 12 segundos foi otimizado para 576 × 1024, 24 fps e aproximadamente 2,5 MB. A faixa de áudio foi removida fisicamente. Carregamento apenas ao entrar na área visível, pausa acessível e respeito à preferência de movimento reduzido.
- Carrossel de estilos da revisão anterior preservado; destaques continuam limitados a seis camisas.
- Área branca antes do rodapé, com Promoção, Novidades, Contato, Serviços e Sobre a gente. Nenhum selo ou bandeira de pagamento não confirmado foi acrescentado.
- Rodapé preto com crédito e link https://nexora13-eight.vercel.app/.
- Instagram: https://www.instagram.com/edermodas_oficial/.

## Regras de venda implementadas

- Entrega para todo o Brasil com cotação por CEP no Melhor Envio e retirada gratuita em Itaúna.
- Frete econômico gratuito quando o subtotal das peças ultrapassa R$ 350,00. Em R$ 350,00 exatos, o frete continua pago. O subtotal considera o preço vigente, inclusive promoções, antes do desconto Pix. A opção gratuita é a cotação econômica disponível para o CEP.
- Pix: desconto de 5% sobre o preço vigente de cada unidade, arredondado em centavos. O frete não recebe desconto. Exemplo: R$ 89,90 → R$ 85,41 no Pix.
- Cartão: cobrança no ambiente do Mercado Pago, com valor normal e frete. O Pix é excluído desse fluxo para manter coerência com o desconto exclusivo do fluxo Pix.
- Preços e estoque são consultados no servidor. A cotação do frete é assinada, vinculada ao CEP, produtos, valores e quantidades e vale por 15 minutos. Se algo mudar, é preciso recalcular.
- Pedidos têm chave de repetição: reenviar a mesma tentativa não reserva estoque outra vez. O webhook verifica assinatura, pedido, total, moeda e modalidade. A confirmação só lança o recebimento uma vez.
- Pedidos não pagos continuam seguindo o cancelamento e a devolução de estoque existentes no painel. Não foi acrescentada uma rotina automática de cancelamento por expiração.
- O Melhor Envio é usado para cotação. A compra e impressão das etiquetas continuam na conta da loja; não há compra automática de etiquetas.

## Configuração necessária antes da publicação

Esta revisão inclui código novo de checkout e uma coluna adicional no banco. Não é apenas uma atualização visual.

1. Faça backup do banco e preserve as configurações e variáveis atuais. Os arquivos de credenciais não estão no ZIP.
2. Revise e aplique `packages/db/migrations/20261110_checkout.sql` no banco utilizado pela loja e pelo painel. Ele adiciona somente a coluna JSON opcional `checkout` a `eder.pedidos`, sem preencher nem remover pedidos antigos. O banco real não foi alterado durante esta revisão. Aplique antes de publicar os novos arquivos, pois as consultas passam a incluir essa coluna.
3. Configure no servidor/Vercel: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` e `SITE_URL` com a URL HTTPS pública, sem barra final. Configure o evento de pagamento para `SITE_URL/api/mp/webhook`. Use credenciais de teste primeiro; `MP_SANDBOX=1` seleciona o link de teste. Na produção, use credenciais de produção e `MP_SANDBOX=0`.
4. Configure o Melhor Envio: `MELHOR_ENVIO_TOKEN`, `MELHOR_ENVIO_CEP_ORIGEM`, `MELHOR_ENVIO_CONTATO` (e-mail da integração), `FRETE_SIGNING_SECRET` (segredo aleatório de pelo menos 32 caracteres) e os serviços desejados em `MELHOR_ENVIO_SERVICOS`, separados por vírgula, se houver restrição. Use `MELHOR_ENVIO_SANDBOX=1` para testes e `0` na produção, com o token do ambiente correspondente.
5. Preencha `apps/loja/config/embalagens.json`: largura, altura e comprimento em centímetros e peso em quilogramas por unidade embalada de cada categoria. Os valores estão vazios de propósito: não foram inventados pesos ou dimensões. Se as peças de uma categoria exigirem medidas diferentes, refine o cadastro antes de usar a cotação em produção.
6. Instale as dependências na raiz (`npm ci`), execute `npm run build -w @eder/loja` e revise com `npm run dev:loja`. Mantenha o Root Directory da Vercel em `apps/loja`.
7. Valide no ambiente de testes: retirada/Pix, retirada/cartão, entrega paga/Pix, entrega paga/cartão, frete gratuito, CEP sem serviço, recusa de cartão, Pix expirado e webhook repetido. Depois publique pelo repositório existente. Nenhuma cobrança real, contratação de frete ou publicação foi executada nesta revisão.

Sem configuração válida, o checkout informa indisponibilidade: não cobra um frete fictício nem registra pagamento como aprovado apenas pelo retorno do Mercado Pago.

## Validação realizada

- TypeScript completo da loja e suas importações: zero diagnósticos, usando as versões declaradas das dependências.
- Testes com provedores simulados: desconto e arredondamento em centavos; limite de frete; cotação; assinatura, validade e adulteração do token; recálculo de preço no servidor; estoque e rollback; repetição de pedidos; cartão; webhook com valor, moeda ou chave incorretos; evento repetido; e falha do provedor.
- Testes dos payloads: QR Pix, chave de idempotência, preferência de cartão, exclusão do Pix no cartão, URL de pagamento e metadados.
- Simulação da home, catálogo, categorias, busca, ofertas e links de WhatsApp.
- Inspeção do vídeo confirmou apenas uma faixa de vídeo, sem áudio.
- Painel, desktop, logos e fotos preexistentes comparados por SHA-256 e preservados. A alteração no pacote de banco é aditiva: campo `checkout` e script SQL.

Não foram executados o build Next.js, testes com banco real, testes nas contas Mercado Pago/Melhor Envio nem revisão visual no navegador. A instalação convencional de dependências continuou bloqueada por EPERM; a checagem de tipos foi realizada com dependências isoladas. Não confundir os testes simulados com homologação dos serviços reais.

## Endereço pendente

O número da loja continua omitido até confirmação: a listagem pública informa 173 e o cadastro empresarial informa 171, loja 02, na Rua Antônio de Matos. Os horários usados são segunda a sexta, 9h–18h, e sábado, 9h–13h. O Instagram foi confirmado pelo usuário.

## Referências técnicas consultadas

- https://docs.melhorenvio.com.br/reference/calculo-de-fretes-por-produtos
- https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/additional-settings/payment-methods
- https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/create-preference/post

## Revisão 16 · privacidade, segurança e acessibilidade

Consulte [AUDITORIA-LOJA-V16.md](AUDITORIA-LOJA-V16.md) para preencher os dados comerciais, confirmar os fluxos de privacidade e devolução e validar as integrações na Vercel. O Google Analytics é opcional e depende da configuração da propriedade e do consentimento do visitante.
