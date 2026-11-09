'use client';
import { useState } from 'react';
import Link from 'next/link';
import { adicionar } from '@/lib/sacola';
import { ordenarTamanhos } from '@eder/db/src/core/util';

type P = { id: number; slug: string; nome: string; preco: number; cores: string[]; estoque: Record<string, number>; imagem: string };
export function Comprar({ p }: { p: P }) {
  const tams = ordenarTamanhos(Object.keys(p.estoque));
  const [tam, setTam] = useState(tams.find((t) => p.estoque[t] > 0) ?? '');
  const [cor, setCor] = useState(p.cores[0] ?? '');
  const [ok, setOk] = useState(false);
  const esgotado = tams.every((t) => p.estoque[t] <= 0);
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); if (!tam) return; adicionar({ produtoId: p.id, slug: p.slug, nome: p.nome, tamanho: tam, cor, qtd: 1, preco: p.preco, imagem: p.imagem }); setOk(true); }}>
      {p.cores.length > 0 && <fieldset><legend>Cor: {cor}</legend><div className="opcoes">{p.cores.map((c) => <label key={c}><input type="radio" name="cor" value={c} checked={cor === c} onChange={() => setCor(c)} /><span>{c}</span></label>)}</div></fieldset>}
      <fieldset><legend>Tamanho</legend><div className="opcoes">{tams.map((t) => <label key={t}><input type="radio" name="tam" value={t} checked={tam === t} disabled={p.estoque[t] <= 0} onChange={() => setTam(t)} /><span aria-label={p.estoque[t] <= 0 ? `${t}, esgotado` : undefined}>{t}</span></label>)}</div>
        {tam && p.estoque[tam] > 0 && p.estoque[tam] <= 2 && <p className="small" style={{ marginTop: 6 }}>{p.estoque[tam] === 1 ? "Última peça neste tamanho." : `Últimas ${p.estoque[tam]} peças neste tamanho.`}</p>}</fieldset>
      <button className="btn" disabled={esgotado || !tam}>{esgotado ? 'Esgotado' : 'Adicionar à sacola'}</button>
      <div aria-live="polite">{ok && <p className="ok">Adicionado. <Link href="/sacola">Ver sacola</Link></p>}</div>
    </form>
  );
}
