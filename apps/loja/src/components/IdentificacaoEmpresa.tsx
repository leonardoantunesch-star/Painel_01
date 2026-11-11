import type { dadosEmpresa } from '@/lib/empresa';

export function IdentificacaoEmpresa({ empresa }: { empresa: ReturnType<typeof dadosEmpresa> }) {
  return <address className="identificacao-empresa">
    <strong>{empresa.razaoSocial || empresa.nome}</strong>
    {empresa.cnpj && <span>CNPJ {empresa.cnpj}</span>}
    <span>{empresa.endereco || 'Itaúna, MG'}</span>
    <a href={`mailto:${empresa.email}`}>{empresa.email}</a>
  </address>;
}
