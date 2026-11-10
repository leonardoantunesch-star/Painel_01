// Fotos da página inicial, em public/vitrine/ (WebP em 640 e 1080 px de largura).
// Vêm das fotos da própria loja. Para trocar: gere os arquivos com os mesmos nomes ou edite esta lista.
export type FotoVitrine = { nome: string; alt: string; larguras: number[]; foco?: string; w: number; h: number };

const f = (nome: string, alt: string, opc: Partial<FotoVitrine> = {}): FotoVitrine => ({ nome, alt, larguras: [640, 1080], w: 1080, h: 1350, ...opc });

export const F = {
  marinhoCampo: f('marinho-campo', 'Homem de camiseta azul-marinho com estampa de prancha e bermuda bege, em um gramado ao fim da tarde', { foco: '50% 30%' }),
  verdeVitrine: f('verde-vitrine', 'Homem sorrindo de camiseta verde lisa e calça branca, em frente à vitrine da Eder Modas'),
  verdeEstampa: f('verde-estampa', 'Homem de camiseta verde com estampa de prancha, na porta da loja, ao lado de um manequim'),
  caramelo: f('caramelo-vitrine', 'Homem de camiseta caramelo lisa olhando para o lado, em frente à vitrine da loja', { w: 1440, h: 1920, foco: '50% 25%' }),
  azulFrente: f('azul-frente', 'Homem de óculos escuros, camiseta azul royal com estampa de prancha e bermuda clara, em um campo'),
  azulLado: f('azul-lado', 'Homem de camiseta azul royal e bermuda clara olhando para o lado, em um campo com árvores'),
  rosaLado: f('rosa-lado', 'Homem de camiseta rosé com estampa pequena no peito e bermuda clara, de perfil, em um gramado', { larguras: [640, 1080], w: 1215, h: 1518 }),
  rosaFrente: f('rosa-frente', 'Homem de camiseta rosé e bermuda clara com as mãos nos bolsos, em um gramado', { larguras: [640, 1080], w: 1215, h: 1518 }),
  preta: f('preta-circulo', 'Homem de camiseta preta com estampa circular e bermuda jeans destroyed, em um campo'),
  begeLado: f('bege-lado', 'Homem de camiseta bege mescla com estampa de prancha em contorno, em um gramado'),
  claraCorpo: f('clara-corpo', 'Homem de camiseta clara com estampa de prancha e bermuda clara, de corpo inteiro, em um campo'),
  capaVermelha: f('capa-vermelha', 'Homem de camiseta vermelha com estampa de prancha e calça branca, na porta da Eder Modas'),
  capaAzul: f('capa-azul', 'Homem de camiseta azul royal e bermuda clara em um gramado ao fim da tarde'),
  capaCaramelo: f('capa-caramelo', 'Homem de camiseta caramelo com estampa de flechas, dentro da loja'),
  catCamisetas: f('cat-camisetas', 'Camiseta azul royal com estampa de prancha'),
  catPolos: f('cat-polos', 'Camisa polo da Eder Modas'),
  catRegatas: f('cat-regatas', 'Regata amarela usada com bermuda clara'),
  catMoletons: f('cat-moletons', 'Jaqueta de moletom com capuz, off-white'),
  catMangaLonga: f('cat-manga-longa', 'Blusa de manga longa com gola alta, caramelo'),
  lojaAreia: f('loja-areia', 'Homem de camiseta bege lisa em frente à vitrine da loja'),
  begePerto: f('bege-perto', 'Detalhe da camiseta bege mescla com estampa de prancha feita de letras, usada com óculos escuros'),
};

export const srcset = (x: FotoVitrine) => x.larguras.map((w) => `/vitrine/${x.nome}-${w}.webp ${w}w`).join(', ');
export const src = (x: FotoVitrine) => `/vitrine/${x.nome}-${x.larguras.includes(1080) ? 1080 : x.larguras[0]}.webp`;
