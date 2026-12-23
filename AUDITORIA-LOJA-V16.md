# Auditoria da loja Eder Modas · revisão 16

A revisão cobre a loja pública e os fluxos de compra, opinião e conta do cliente. O painel e o aplicativo desktop seguem no pacote completo. A ativação na Vercel e a verificação dos serviços contratados dependem da configuração real da loja.

## O que mudou

- O rodapé dá acesso à Política de Privacidade, aos Termos de Uso e Compra, à política de trocas, cancelamento e reembolso, aos pedidos sobre dados pessoais e às preferências de cookies.
- O pedido de exclusão abre um e-mail preenchido para revisão e envio pela pessoa. A equipe recebe o pedido no endereço da loja e verifica a identidade por um canal apropriado antes de acessar, corrigir ou excluir registros. O fluxo também atende pedidos de acesso e correção.
- O formulário de opinião aceita mensagens sem nome, contato ou nota. O formulário informa que a mensagem é privada e orienta a evitar CPF, dados bancários e dados sensíveis. O checkout pede CEP e endereço somente para entrega, valida o WhatsApp com DDD e explica o uso do e-mail no pagamento.
- A consulta do Pix exige o código e a chave aleatória da compra. A resposta contém somente o indicador de pagamento e usa `Cache-Control: private, no-store`. O código de acesso da conta tem limite de tentativas, validade e atualização atômica no consumo.
- Com o GA4 configurado, o aviso oferece aceitar, recusar e personalizar. A escolha fica no navegador por até 180 dias e pode ser revista no rodapé. A recusa mantém a sacola e a conta disponíveis. A revogação desativa a tag, remove os cookies GA no domínio da loja e recarrega a página quando a tag havia sido executada. A preferência também se propaga entre abas.
- O topo ganhou um controle de pausa para os avisos. A navegação oferece atalho para o conteúdo, indicadores de foco, foco inicial nos diálogos e retorno ao controle ao fechar. Os textos do rodapé e das políticas foram ajustados para contraste e leitura em telas estreitas.
- A comunicação de entrega remete à cobertura por CEP. O frete econômico gratuito considera subtotal de peças acima de R$ 350 antes do desconto Pix e depende da modalidade disponível para o CEP. O desconto de 5% do Pix incide nas peças. Depoimentos poderão ser publicados quando houver relatos reais com autorização verificável.

## Integrações e dados

| Serviço | Quando é usado | Dados envolvidos |
| --- | --- | --- |
| Mercado Pago | Checkout e confirmação pelo servidor. Cartão é preenchido no ambiente do provedor. | Referência, valor, e-mail, chave técnica da compra e confirmação do pagamento. |
| Melhor Envio e transportadora | Cotação no servidor. Expedição conforme serviço contratado pela loja. | Na cotação, CEP de destino, medidas, peso, quantidade e valor dos itens. Para postar, os dados de entrega necessários à expedição. |
| WhatsApp e Meta | Clique em contato e envio de código da conta quando ativado. | Número, conteúdo da mensagem ou código, conforme o fluxo. |
| Hospedagem e banco | Operação da loja e do painel. | Registros operacionais, cadastro, pedidos, opiniões e metadados técnicos de acesso. |
| Google Analytics | Carregamento opcional com escolha afirmativa e identificador GA4 configurado. | Visualizações da home e da página genérica de produto, identificadores do navegador e dados técnicos da conexão. URLs com parâmetros e rotas de checkout, conta e atendimento ficam fora da medição configurada. |
| Instagram, Google Maps, Heel Clothing e ChromaSync | Links externos acessados por iniciativa do visitante. | Ao abrir o link, o destino aplica sua política e pode receber informações da conexão. |
| Anthropic, Mercado Livre e Mercado Pago Point no painel | Recursos condicionados às credenciais e ao uso da equipe. | Anthropic pode receber textos de atendimento e dados operacionais. As integrações comerciais do painel processam dados de vendas, anúncios ou pagamentos conforme a operação. Revisar os contratos e os fluxos efetivamente ativos. |

Os scripts externos opcionais encontrados no fluxo público foram limitados à tag GA4. As fontes, fotos e marcas do layout são servidas localmente. A política de segurança de conteúdo abre os domínios do Analytics somente com ID válido. A política mantém a configuração de scripts inline usada pela aplicação Next.js. O cadeado no rodapé indica HTTPS detectado no navegador.

## Auditoria executada

| Área | Verificação |
| --- | --- |
| Tipagem e regressões | Checagem TypeScript e simulações da home, catálogo, busca, ofertas, checkout, cotação assinada, Pix, cartão, webhook e fluxos de sessão do painel. |
| Cookies | Chrome verificou ausência da tag antes da escolha, recusa após recarga, personalização pelo teclado, envio de visualização sanitizada, exclusão de rotas com parâmetros, revogação, remoção de cookie e expiração. A requisição do script foi interceptada no teste. |
| Acessibilidade | Verificação axe-core em Chrome na home, no aviso e diálogo de cookies, nas políticas, nas páginas de pagamento e entrega, na opinião, no checkout e no menu móvel. O axe-core não apontou violações automáticas nos cenários testados. Foram testados foco, Escape e atalho para o conteúdo. Contraste sobre fotografias e a experiência com leitores de tela reais requerem verificação manual complementar. |
| Formulários e responsividade | Testes com dados sintéticos nas larguras de 320, 390, 768 e 1440 px. Opinião com e sem contato, foco de erro sem apagar a mensagem, dados de entrega condicionais, cotação simulada e link de exclusão. O código servidor também foi testado para opinião, validação, limite de envios e consulta privada do Pix. |

Os testes de navegador renderizaram os componentes da loja com catálogo sintético e respostas de integração interceptadas. As simulações do servidor executaram o código de checkout com banco e provedores substituídos. O aceite final em produção precisa verificar o Next.js na Vercel, o domínio e as respostas dos provedores reais.

## Dados e decisões pendentes antes da publicação

1. Confirmar razão social, CNPJ, endereço comercial completo, e-mail monitorado, WhatsApp e horários. Preencher `LOJA_RAZAO_SOCIAL`, `LOJA_CNPJ` e `LOJA_ENDERECO_COMERCIAL` na Vercel. O e-mail vem da configuração da loja, com `eder.modas@yahoo.com.br` como endereço padrão. Confirmar qual número da Rua Antônio de Matos é o correto. Manter a identificação de loja em montagem enquanto os dados e a operação estiverem pendentes.
2. Definir quem recebe e acompanha pedidos de acesso, correção e exclusão, como confirma a identidade e como comunica a resposta. Registrar a base legal e o prazo por categoria, inclusive opiniões, compras, logs, códigos, backups e registros obrigatórios. Verificar transferências internacionais, região dos serviços, contratos e descarte. Aplicar prazos de exclusão de acordo com as hipóteses legais.
3. Confirmar o processo de cancelamento, postagem reversa e reembolso, incluindo como o cliente recebe confirmação de seu pedido de atendimento. Validar disponibilidade e estoque, serviços Correios/SEDEX habilitados, prazo real de postagem, cobertura por CEP e envio econômico gratuito. Confirmar a autorização comercial da Heel Clothing.
4. Configurar banco, credenciais de pagamento e frete, webhook, atendimento e expedição segundo `ATIVAR-LOJA-V4.md`. Testar retirada e entrega, Pix e cartão, confirmação, cancelamento e estorno em ambiente de teste. Verificar o envio e o recebimento reais de e-mail e WhatsApp. A revisão não exige nova migração além das já previstas para o checkout.
5. Para ativar a medição, configurar a propriedade GA4 antes de preencher `GA_MEASUREMENT_ID` na loja. Desativar medição otimizada, eventos automáticos de mudança de URL, Google Signals e recursos de publicidade. Revisar retenção e compartilhamento no painel do Google e conferir no navegador e no DebugView que somente os eventos previstos chegam depois do consentimento. Com a variável vazia, a tag permanece desativada e as preferências ficam disponíveis para consulta.
6. Validar HTTPS e cabeçalhos no domínio definitivo. Repetir testes com Safari/iOS, Android, navegação ampliada e leitores de tela. Revisar a operação do painel e as permissões de acesso ao banco. A verificação técnica cobre os cenários descritos e a avaliação de conformidade da operação depende dos dados e decisões acima.

## Referências oficiais

- [Lei Geral de Proteção de Dados Pessoais](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- [ANPD · Direitos dos titulares](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares)
- [ANPD · Guia orientativo sobre cookies e proteção de dados pessoais](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_orientativo_cookies_e_protecao_de_dados_pessoais)
- [Decreto nº 7.962/2013 · Comércio eletrônico](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm)
- [Código de Defesa do Consumidor · Art. 49](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm)
- [W3C · Diretrizes de Acessibilidade para Conteúdo Web 2.2](https://www.w3.org/Translations/WCAG22-pt-BR/)
- [Google · Consentimento de tags](https://developers.google.com/tag-platform/security/concepts/consent-mode)
- [Google · Visualizações de página no GA4](https://developers.google.com/analytics/devguides/collection/ga4/views)

