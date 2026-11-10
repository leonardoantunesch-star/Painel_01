# Eder Modas — landing revisada (10/11/2026)

Este é o projeto completo, incluindo loja, painel, desktop e banco. A pasta original Painel_01 não foi modificada. O ZIP não contém dependências, builds, histórico Git nem arquivos com credenciais. Preserve seu .env e a conexão do repositório existente com a Vercel.

## Aplicar

O arquivo ALTERACOES.json lista exatamente os arquivos alterados. Copie esses arquivos para as mesmas pastas do repositório existente; não apague o restante. O pacote completo serve também como cópia de revisão. Como alternativa, o ZIP incremental contém os mesmos arquivos alterados.

Na raiz, execute `npm ci`, depois `npm run build -w @eder/loja`. Para revisão: `npm run dev:loja` e http://localhost:3001. Mantenha o DATABASE_URL existente; esta atualização não requer seed nem migração. Após revisar, envie o commit para a branch já conectada à Vercel; Root Directory da loja: apps/loja.

## Resultado

- Marca original à esquerda, navegação ao lado e ações à direita.
- Home curta: capa, estilos em carrossel, até seis camisas em destaque e chamada para atendimento. Catálogo completo apenas nas páginas de consulta.
- Carrosséis com rolagem horizontal e setas; estados de início/fim; imagens pequenas nos destaques.
- Preto puro #000 no atendimento, rodapé e faixa superior.
- Fotografias sem zoom ou cortes adicionais nos cartões e categorias; versões mais abertas da mesma peça quando existentes; capa substituída por fotografia com cabeça completa.
- Contatos agrupados em Contato, Nossa loja, Serviços e Sobre a loja.
- Logos, imagens originais, painel, banco, checkout, pedidos, autenticação, desktop e configuração Vercel preservados. Nenhuma publicação realizada.

## Contato e pendência

Telefone encontrado em duas fontes: (37) 99801-6356. O telefone configurado no painel continua tendo prioridade.
Horários publicados no diretório Locais do Brasil: segunda a sexta, 9h–18h; sábado, 9h–13h; domingo fechado. Não foi possível confirmar a ficha diretamente no Google Maps.
Rua Antônio de Matos, Centro, Itaúna–MG, CEP 35680-030. Número omitido até confirmação: o diretório informa 173; o cadastro empresarial informa 171, loja 02.
Fontes:
https://www.locaisdobrasil.com.br/encontre/loja-de-roupa/itauna-mg/eder-modas/67eecebb82eb0865259e41fe
https://casadosdados.com.br/solucao/cnpj/heel-clothing-confeccao-e-comercio-ltda-44769741000107

## Fotografias

Inspecionadas visualmente as 53 imagens distintas locais: 21 da vitrine e 32 de produtos. Todas mantêm os pixels originais. Treze referências de produto passam a usar versões mais abertas da mesma roupa, disponíveis na vitrine. As imagens enviadas pelo painel não são substituídas.
Algumas fotos de origem já contêm cortes no cabelo, principalmente camisa-azul-clara, camiseta-branca-prancha, camiseta-verde-oliva, gola-alta-caramelo e gola-alta-marrom. A camiseta-caramelo-flechas ganhou a versão mais aberta disponível, ainda com pouca margem superior. A camiseta-cafe também tem margem superior muito curta. Recuperar partes ausentes exige os arquivos originais sem recorte; não foram inventados rostos ou cabelos. Essas limitações não afetam a nova capa nem as fotos escolhidas para os estilos.

## Verificação

Sintaxe dos 37 arquivos TS/TSX da loja validada com o parser TypeScript. Simulação com o catálogo de exemplo confirmou: home sem grade completa, seis destaques, carrossel de estilos, catálogo completo, categoria, busca, busca sem resultado, ofertas e normalização do WhatsApp. Essa simulação não usa nem altera o banco real.
Comparação SHA-256 confirmou painel, desktop, pacotes, imagens e logos intactos. Não houve remoção de arquivos.
O build Next.js, a checagem completa de tipos, a integração com o banco real e a revisão visual no navegador permanecem pendentes: a instalação de dependências falhou com EPERM no Windows. Não considerar essas verificações como realizadas.
