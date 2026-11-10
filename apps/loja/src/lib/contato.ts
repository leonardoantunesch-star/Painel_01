// Consulta pública em 10/11/2026. Telefone corroborado pelo cadastro da empresa.
// Endereço: diretório informa 173; cadastro empresarial informa 171, loja 02.
// O número foi omitido até confirmação da loja. Não altera dados do painel.
// Horários: https://www.locaisdobrasil.com.br/encontre/loja-de-roupa/itauna-mg/eder-modas/67eecebb82eb0865259e41fe
export const contato = {
  instagram: 'https://www.instagram.com/edermodas_oficial/',
  telefone: '37998016356',
  telefoneExibicao: '(37) 99801-6356',
  mapa: 'https://www.google.com/maps/dir/?api=1&destination=-20.0745689,-44.574780999999994',
};

export function whatsappUrl(telefone: string) {
  const digitos = telefone.replace(/\D/g, '');
  return `https://wa.me/${digitos.length > 11 && digitos.startsWith('55') ? digitos : `55${digitos}`}`;
}
