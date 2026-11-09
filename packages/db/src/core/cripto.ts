import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

// Cifra tokens de integração antes de guardar no banco (AES-256-GCM). Se o banco vazar, os tokens não vazam junto.
const chave = () => {
  const s = process.env.TOKENS_KEY || process.env.SESSION_SECRET || '';
  if (s.length < 32) throw new Error('Defina TOKENS_KEY (ou SESSION_SECRET) com pelo menos 32 caracteres.');
  return createHash('sha256').update('eder-tokens:' + s).digest();
};
export function cifrar(texto: string) {
  const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', chave(), iv);
  const dados = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), dados].map((b) => b.toString('base64url')).join('.');
}
export function decifrar(guardado: string) {
  const [iv, tag, dados] = guardado.split('.').map((x) => Buffer.from(x, 'base64url'));
  const d = createDecipheriv('aes-256-gcm', chave(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(dados), d.final()]).toString('utf8');
}
