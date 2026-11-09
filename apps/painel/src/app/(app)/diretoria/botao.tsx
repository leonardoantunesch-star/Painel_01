'use client';
import { useFormStatus } from 'react-dom';
export function Botao() { const { pending } = useFormStatus(); return <button className="btn" disabled={pending}>{pending ? 'Gerando...' : 'Gerar resumo da semana'}</button>; }
