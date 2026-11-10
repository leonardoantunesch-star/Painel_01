// Versões mais abertas da MESMA peça. Fotos enviadas pelo painel seguem intactas.
const abertas: Record<string, string> = {
  'camiseta-azul-royal-prancha': 'azul-frente',
  'camiseta-azul-royal': 'capa-azul',
  'camiseta-bege-lisa': 'loja-areia',
  'camiseta-caramelo-flechas': 'capa-caramelo',
  'camiseta-creme-estampa': 'bege-lado',
  'camiseta-preta-circulo': 'preta-circulo',
  'camiseta-preta-prancha': 'marinho-campo',
  'camiseta-rose': 'rosa-frente',
  'camiseta-verde-lisa': 'verde-vitrine',
  'camiseta-vermelha-prancha': 'capa-vermelha',
  'regata-amarela': 'cat-regatas',
  'jaqueta-moletom-off-white': 'cat-moletons',
  'polo-caramelo': 'cat-polos',
};

export function fotoVitrine(imagem: string | null) {
  const nome = imagem?.match(/^\/produtos\/fotos\/([^/]+)\.webp$/)?.[1];
  return nome && abertas[nome] ? `/vitrine/${abertas[nome]}-1080.webp` : imagem || '/produtos/camiseta.svg';
}
