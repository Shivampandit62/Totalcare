import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NeedSpire — Every need. One place.',
    short_name: 'NeedSpire',
    description:
      'Book trusted professionals for home cleaning, repairs, salon, relocation and more.',
    start_url: '/',
    display: 'standalone',
    background_color: '#120e0f',
    theme_color: '#801824',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/images/needspire-logo.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
        purpose: 'any',
      },
    ],
  };
}
