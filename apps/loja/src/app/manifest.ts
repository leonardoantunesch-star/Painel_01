import type { MetadataRoute } from 'next';

// Permite instalar no celular e no computador ("Adicionar à tela inicial" / "Instalar app").
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Eder Modas for man', short_name: 'Eder Modas', description: 'Moda masculina da Eder Modas', lang: 'pt-BR',
    start_url: '/', scope: '/', display: 'standalone', background_color: '#F4F4F4', theme_color: '#111111',
    icons: [
      { src: '/pwa/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa/icone-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/pwa/icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
