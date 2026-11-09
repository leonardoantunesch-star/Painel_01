'use server';
import { revalidatePath } from 'next/cache';
import { db, config } from '@eder/db';
import { exigir } from '@/lib/auth';
import { gerarEEnviar } from '@/lib/relatorios';

export async function salvarAutomaticos(fd: FormData) {
  await exigir('diretoria');
  const valor = { semanal: fd.get('semanal') === 'on', mensal: fd.get('mensal') === 'on' };
  await db.insert(config).values({ chave: 'relatorios', valor }).onConflictDoUpdate({ target: config.chave, set: { valor } });
  revalidatePath('/relatorio');
}

export type EstadoEnvio = { msg?: string; erro?: boolean };
// Gera de novo o último período fechado e envia agora (serve de teste do envio pelo WhatsApp).
export async function enviarAgora(_: EstadoEnvio, fd: FormData): Promise<EstadoEnvio> {
  await exigir('diretoria');
  const tipo = fd.get('tipo') === 'mes' ? 'mes' : 'semana';
  try {
    const r = await gerarEEnviar(tipo, { forcar: true });
    revalidatePath('/relatorio');
    const ok = r.envios.filter((e) => e.ok).map((e) => e.nome);
    if (ok.length) return { msg: `Relatório gerado e enviado para ${ok.join(', ')}.` };
    return { msg: `Relatório gerado (PDF disponível abaixo), mas não enviado: ${r.envios.map((e) => e.erro).join(' ')}`, erro: true };
  } catch (e) { console.error(e); return { msg: 'Não foi possível gerar o relatório agora. Tente de novo em instantes.', erro: true }; }
}
