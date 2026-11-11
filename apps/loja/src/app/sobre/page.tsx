import Link from 'next/link';
import { contato, whatsappUrl } from '@/lib/contato';
export const metadata = { title: 'Sobre a Eder Modas' };
export default function Sobre() {
  return <div className="wrap legal"><h1>Eder Modas</h1><p>Moda masculina em Itaúna, com atendimento na loja e entrega para todo o Brasil.</p><h2 id="heel-clothing">Revendedor oficial Heel Clothing</h2><p>Conheça as peças disponíveis na nossa coleção e escolha como prefere receber: retirada em Itaúna ou entrega no seu endereço.</p><p><a href="https://www.heelclothing.com.br/" target="_blank" rel="noopener noreferrer">Conheça a Heel Clothing</a></p><h2>Fale com a gente</h2><a href={whatsappUrl(contato.telefone)} target="_blank" rel="noopener noreferrer">WhatsApp da Eder Modas</a><a href={contato.instagram} target="_blank" rel="noopener noreferrer">Instagram @edermodas_oficial</a><Link href="/entregas">Entregas e retirada</Link><Link href="/?todas=1">Explore a coleção</Link></div>;
}
