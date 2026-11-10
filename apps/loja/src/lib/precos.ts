export const LIMITE_FRETE_GRATIS = 35000;
export const precoPix = (centavos: number) => Math.round(centavos * 95 / 100);
export const freteGratis = (subtotal: number) => subtotal > LIMITE_FRETE_GRATIS;
export function resumoCompra(itens: { preco: number; qtd: number }[], pagamento: 'pix' | 'cartao', frete = 0) {
  const subtotal = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
  const pecas = itens.reduce((s, i) => s + (pagamento === 'pix' ? precoPix(i.preco) : i.preco) * i.qtd, 0);
  return { subtotal, descontoPix: subtotal - pecas, frete, total: pecas + frete };
}
