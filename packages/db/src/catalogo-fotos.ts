// Cadastra (ou atualiza) as peças fotografadas da loja, a partir de catalogo-fotos.json.
// Uso: DATABASE_URL=... npx tsx packages/db/src/catalogo-fotos.ts [--estoque-teste]
// Preço e estoque são só o ponto de partida: o dono ajusta tudo em Produtos e estoque no painel.
import lista from './catalogo-fotos.json';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const teste = process.argv.includes('--estoque-teste');
const tam = (cat: string) => (['Camisetas', 'Regatas', 'Polos', 'Manga longa', 'Camisas', 'Moletons'].includes(cat) ? ['P', 'M', 'G', 'GG'] : ['U']);

for (const [i, [slug, nome, categoria, cor, , preco, descricao]] of (lista as [string, string, string, string, number, number, string][]).entries()) {
  const estoque = Object.fromEntries(tam(categoria).map((t, k) => [t, teste ? [2, 4, 3, 1][k] ?? 1 : 0]));
  await sql`insert into eder.produtos (slug, nome, categoria, descricao, preco, cores, estoque, imagem, ativo, destaque, exemplo)
    values (${slug}, ${nome}, ${categoria}, ${descricao}, ${preco}, ${sql.json([cor])}, ${sql.json(estoque)}, ${'/produtos/fotos/' + slug + '.webp'}, true, ${i < 8}, true)
    on conflict (slug) do update set nome = excluded.nome, categoria = excluded.categoria, descricao = excluded.descricao, imagem = excluded.imagem, cores = excluded.cores`;
}
console.log(`${lista.length} peças cadastradas${teste ? ' (com estoque de teste)' : ''}.`);
await sql.end();
