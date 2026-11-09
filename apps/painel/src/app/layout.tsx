import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: { default: 'Painel · Eder Modas', template: '%s · Painel Eder Modas' }, robots: { index: false, follow: false } };

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
