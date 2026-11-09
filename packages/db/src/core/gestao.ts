import { addDias } from './util';

// Custo médio ponderado: (estoque atual × custo atual + qtd comprada × custo novo) / estoque total.
// Sem custo anterior (ou estoque zerado), vale o custo da compra.
export function custoMedio(estoqueAtual: number, custoAtual: number | null, qtd: number, custoNovo: number) {
  const base = Math.max(0, estoqueAtual);
  if (custoAtual == null || base === 0) return custoNovo;
  return Math.round((base * custoAtual + qtd * custoNovo) / (base + qtd));
}

// Divide o total em n parcelas a cada 30 dias, a primeira em "prazo" dias. A sobra de centavos vai na primeira.
export function parcelasCompra(total: number, n: number, data: string, prazo: number) {
  const p = Math.floor(total / n); const resto = total - p * n;
  return Array.from({ length: n }, (_, i) => ({ valor: p + (i === 0 ? resto : 0), vencimento: addDias(data, prazo + 30 * i) }));
}

export type VendaProduto = { produtoId: number; receita: number; qtd: number; ultima: string | null };
export type ProdutoBase = { id: number; nome: string; categoria: string; preco: number; precoPromo: number | null; custo: number | null; estoque: Record<string, number>; ativo: boolean };
export type LinhaABC = {
  id: number; nome: string; categoria: string; receita: number; qtd: number; pct: number; acumulado: number;
  classe: 'A' | 'B' | 'C'; estoque: number; coberturaDias: number | null; margem: number | null; ultima: string | null; parado: boolean;
};

// Curva ABC pela receita do período: A = até 80% do faturamento, B = até 95%, C = o resto (inclui quem não vendeu).
// Cobertura = quantos dias o estoque dura no ritmo de venda do período. Parado = tem estoque e não vende há "diasParado".
export function curvaABC(ps: ProdutoBase[], vendas: VendaProduto[], dias: number, hojeISO: string, diasParado = 60): LinhaABC[] {
  const v = new Map(vendas.map((x) => [x.produtoId, x]));
  const linhas = ps.filter((p) => p.ativo || v.has(p.id)).map((p) => {
    const x = v.get(p.id); const est = Object.values(p.estoque).reduce((s, n) => s + Math.max(0, n), 0);
    const preco = p.precoPromo ?? p.preco; const ritmo = x ? x.qtd / dias : 0;
    const ultima = x?.ultima ?? null;
    const semVenda = !ultima || (Date.parse(hojeISO) - Date.parse(ultima)) / 864e5 >= diasParado;
    return { id: p.id, nome: p.nome, categoria: p.categoria, receita: x?.receita ?? 0, qtd: x?.qtd ?? 0, estoque: est,
      coberturaDias: ritmo > 0 ? Math.round(est / ritmo) : null,
      margem: p.custo != null && preco > 0 ? Math.round(((preco - p.custo) / preco) * 1000) / 10 : null,
      ultima, parado: est > 0 && semVenda };
  }).sort((a, b) => b.receita - a.receita || a.nome.localeCompare(b.nome));
  // Total só das peças ligadas a produtos (vendas avulsas da maquininha ou anúncios sem SKU ficam de fora da curva).
  const total = linhas.reduce((s, l) => s + l.receita, 0);
  let acc = 0;
  return linhas.map((l) => {
    const antes = acc; acc += l.receita;
    const pct = total ? (l.receita / total) * 100 : 0; const acumulado = total ? (acc / total) * 100 : 0;
    // A classe olha onde o produto COMEÇA na curva, para o primeiro item nunca cair em B só por ser grande.
    const ini = total ? (antes / total) * 100 : 100;
    const classe: LinhaABC['classe'] = l.receita === 0 ? 'C' : ini < 80 ? 'A' : ini < 95 ? 'B' : 'C';
    return { ...l, pct: Math.round(pct * 10) / 10, acumulado: Math.round(acumulado * 10) / 10, classe };
  });
}

// Progresso da meta: quanto falta e quanto precisa vender por dia nos dias que restam.
export function progressoMeta(meta: number, vendido: number, mes: string, hojeISO: string) {
  const [a, m] = mes.split('-').map(Number); const diasMes = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const atual = hojeISO.slice(0, 7);
  const passados = mes < atual ? diasMes : mes > atual ? 0 : Number(hojeISO.slice(8, 10));
  const restam = Math.max(0, diasMes - passados + (mes === atual ? 1 : 0));
  const falta = Math.max(0, meta - vendido);
  const esperado = Math.round((meta * passados) / diasMes);
  return { pct: meta ? Math.round((vendido / meta) * 1000) / 10 : 0, falta, porDia: restam ? Math.ceil(falta / restam) : 0, restam, noRitmo: vendido >= esperado };
}
