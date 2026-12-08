// Textos da loja online que o dono edita no painel (aba "Loja online").
// Ficam em eder.config, chave 'vitrine'. Campo vazio ou ausente volta para o padrão abaixo.
export type Aviso = { texto: string; link?: string };
export type Vitrine = {
  capa: { titulo: string; subtitulo: string; botao1: string; link1: string; botao2: string; link2: string };
  avisos: Aviso[];
  destaques: { titulo: string; texto: string };
  sobre: { titulo: string; texto: string };
};

export const VITRINE_PADRAO: Vitrine = {
  capa: {
    titulo: 'Roupa boa para o seu dia a dia',
    subtitulo: 'Camisetas, camisas, manga longa e moletons da Eder Modas, em Itaúna.',
    botao1: 'Ver novidades', link1: '/?c=Novidades',
    botao2: 'Comprar camisetas', link2: '/?c=Camisetas',
  },
  avisos: [
    { texto: '5% OFF em compras no PIX' },
    { texto: 'Revendedor oficial Heel Clothing', link: 'https://www.heelclothing.com.br/' },
    { texto: 'Frete grátis acima de R$ 350' },
  ],
  destaques: { titulo: 'Em destaque', texto: 'Uma seleção para começar.' },
  sobre: {
    titulo: 'Eder Modas, moda masculina para vestir do seu jeito',
    texto: 'Em Itaúna, a Eder Modas reúne camisetas, camisas, peças de manga longa, moletons e regatas. Encontre combinações para o trabalho, os passeios e os momentos de descanso.\nExplore a coleção, confira os tamanhos disponíveis e conte com nossa equipe para escolher suas peças.',
  },
};

// Link aceito: caminho da própria loja (/...) ou endereço https. Qualquer outra coisa vira vazio.
export function linkSeguro(v: unknown): string {
  const s = String(v ?? '').trim().slice(0, 300);
  if (/^\/(?!\/)[^\s]*$/.test(s)) return s;
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

const txt = (v: unknown, max: number) => String(v ?? '').replace(/\s+\n/g, '\n').trim().slice(0, max);

// Junta o que está salvo com o padrão, campo a campo, sempre limpando o que veio do banco.
export function montarVitrine(salvo: unknown): Vitrine {
  const s = (salvo && typeof salvo === 'object' ? salvo : {}) as Partial<Record<keyof Vitrine, Record<string, unknown>>> & { avisos?: unknown };
  const P = VITRINE_PADRAO;
  const campo = <K extends 'capa' | 'destaques' | 'sobre'>(k: K, c: keyof Vitrine[K], max: number) => txt(s[k]?.[c as string], max) || (P[k][c] as string);
  const avisos = Array.isArray(s.avisos)
    ? s.avisos.slice(0, 4).map((a) => ({ texto: txt((a as Aviso)?.texto, 90), link: linkSeguro((a as Aviso)?.link) || undefined })).filter((a) => a.texto)
    : P.avisos;
  return {
    capa: {
      titulo: campo('capa', 'titulo', 70), subtitulo: campo('capa', 'subtitulo', 160),
      botao1: campo('capa', 'botao1', 30), link1: linkSeguro(s.capa?.link1) || P.capa.link1,
      botao2: txt(s.capa?.botao2, 30) || (s.capa ? '' : P.capa.botao2), link2: linkSeguro(s.capa?.link2) || P.capa.link2,
    },
    avisos,
    destaques: { titulo: campo('destaques', 'titulo', 50), texto: s.destaques ? txt(s.destaques.texto, 120) : P.destaques.texto },
    sobre: { titulo: campo('sobre', 'titulo', 90), texto: campo('sobre', 'texto', 1200) },
  };
}
