import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'EduFlow.pk', short_name: 'EduFlow', start_url: '/portal', scope: '/', display: 'standalone',
    description: 'Attendance, fees, exams, timetables and parent updates for Pakistani schools and colleges.',
    background_color: '#0b1120', theme_color: '#0b1120', categories: ['education', 'business'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
