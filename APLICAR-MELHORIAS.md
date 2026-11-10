# Eder Modas — revisão da loja

## Aplicar ao projeto

1. Faça um commit ou uma cópia dos quatro arquivos atuais antes de substituir.
2. Extraia `eder-modas-melhorias.zip` na raiz `C:\Users\Eder\Documents\GitHub\Painel_01`, mantendo a estrutura de pastas. Substitua somente os quatro arquivos incluídos em `apps/loja/src`.
3. Na raiz do projeto, execute `npm ci` e `npm run build -w @eder/loja`.
4. Para revisar no navegador, execute `npm run dev:loja` e abra http://localhost:3001. A loja utiliza o banco configurado em `DATABASE_URL`; não execute seed ou migrações para aplicar esta revisão visual.
5. Confira a página inicial, categorias, busca, produto e sacola em computador e celular. Confira também a abertura e o fechamento do menu com Tab, Shift+Tab e Escape.
6. Após validar, faça commit e push para a branch conectada à Vercel. Preserve as variáveis de ambiente existentes. O Root Directory da loja continua sendo `apps/loja`.

Alternativa: o arquivo `eder-modas-melhorias.patch` contém a mesma alteração. Na raiz do repositório, use `git apply --check caminho/eder-modas-melhorias.patch` e depois `git apply caminho/eder-modas-melhorias.patch`. Não aplique o patch se já substituiu os arquivos pelo ZIP.

## O que mudou

- Capa com fotografia original, composição editorial, fundo neutro e chamadas para coleção e novidades.
- Identificação da Eder Modas de Itaúna e seção de atendimento presencial.
- Categorias dinâmicas: todas as categorias com produtos podem aparecer; as demais usam a fotografia de um produto da própria categoria.
- Hierarquia de títulos, espaçamento, filtros e cartões de produto revisados para desktop e celular.
- Etiquetas de novidade ou desconto nos cartões, mantendo os preços do catálogo.
- Caminho de navegação e título principal visível nas páginas de listagem.
- Menu móvel com foco contido no diálogo e devolvido ao botão ao fechar.
- Campo de busca sincronizado com a consulta da URL.

## Preservado

Logos, monogramas, fotografias, fontes, banco, painel, pagamentos, pedidos e configuração Next.js/Vercel. A referência estética não inclui uso de marcas ou imagens da Hugo Boss ou da Serafine.

## Validação e limites

Comparação dos arquivos confirmou quatro alterações e 279 arquivos idênticos. Todos os arquivos de `public/marca` e o componente `Marca.tsx` são idênticos aos originais; os arquivos de marca foram conferidos por SHA-256.

A instalação das dependências foi bloqueada pelo Windows ao criar os links dos workspaces (EPERM). Uma instalação isolada também não foi concluída. Portanto, o build Next.js, a checagem de tipos e a inspeção visual no navegador não foram executados. Esta entrega não foi publicada na Vercel e não deve ser considerada homologada em produção antes dos passos de validação acima.
