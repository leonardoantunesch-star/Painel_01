import 'server-only';
import { contato, whatsappUrl } from './contato';
import type { Loja } from './dados';

export function dadosEmpresa(loja: Loja) {
  const email = typeof loja.email === 'string' ? loja.email.trim() : '';
  return {
    nome: loja.nome,
    razaoSocial: process.env.LOJA_RAZAO_SOCIAL?.trim(),
    cnpj: process.env.LOJA_CNPJ?.trim(),
    endereco: process.env.LOJA_ENDERECO_COMERCIAL?.trim(),
    email: /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) ? email : 'eder.modas@yahoo.com.br',
    whatsapp: whatsappUrl(loja.whatsapp || contato.telefone),
  };
}

export function linkEmail(email: string, assunto: string, mensagem: string) {
  return `mailto:${email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(mensagem)}`;
}
