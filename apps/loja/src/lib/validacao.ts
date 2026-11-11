export function telefoneBrasil(valor: string) {
  if (!/^[\d\s()+-]+$/.test(valor)) return '';
  const digitos = valor.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  return /^[1-9]\d{9,10}$/.test(digitos) ? digitos : '';
}
