'use server';
import { z } from 'zod';
import { db, mensagens, analisarPorRegras } from '@eder/db';
import { dentroDoLimite } from '@/lib/dados';
import { telefoneBrasil } from '@/lib/validacao';

const Dados = z.object({
  nome: z.string().trim().max(80).optional(),
  contato: z.string().trim().max(120).refine(valor => !valor || !!telefoneBrasil(valor) || z.email().safeParse(valor).success, 'Informe um WhatsApp com DDD ou um e-mail válido.').optional(),
  nota: z.string().regex(/^[1-5]?$/).optional(),
  texto: z.string().trim().min(5, 'Escreva sua mensagem com pelo menos cinco caracteres.').max(2000),
  site: z.string().max(0).optional(),
});

export async function enviarOpiniao(_: unknown, fd: FormData) {
  const dados = Dados.safeParse(Object.fromEntries(fd));
  if (!dados.success) {
    const campo = String(dados.error.issues[0]?.path[0] ?? '');
    const mensagensCampo: Record<string, string> = {
      contato: 'Informe um WhatsApp com DDD ou um e-mail válido.',
      nome: 'Use até 80 caracteres no nome.',
      texto: 'Escreva uma mensagem de 5 a 2.000 caracteres.',
      nota: 'Escolha uma nota de 1 a 5.',
    };
    return { erro: mensagensCampo[campo] || 'Confira os campos da mensagem.', campo, ok: false };
  }
  const { nome, contato, nota, texto } = dados.data;
  try {
    if (!(await dentroDoLimite('opiniao', 3, 10))) return { erro: 'Recebemos várias mensagens em pouco tempo. Tente novamente mais tarde.', campo: '', ok: false };
    await db.insert(mensagens).values({ canal: 'site', autorNome: nome || 'Sem identificação', autorContato: contato || null, texto, nota: nota ? Number(nota) : null, analise: analisarPorRegras(texto) });
    return { erro: '', campo: '', ok: true };
  } catch {
    return { erro: 'Não foi possível enviar a mensagem agora. Tente novamente mais tarde.', campo: '', ok: false };
  }
}
