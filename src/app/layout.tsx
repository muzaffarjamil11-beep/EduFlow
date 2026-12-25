import type { Metadata, Viewport } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/noto-naskh-arabic/400.css';
import '@fontsource/noto-naskh-arabic/700.css';
import '@fontsource/noto-nastaliq-urdu/400.css';
import './globals.css';
import { Overlays } from '@/components/overlays';
import { THEME_SCRIPT, themeVars } from '@/lib/theme';

export const metadata: Metadata = {
  title: { default: 'EduFlow.pk - Pakistani School & College ERP', template: '%s · EduFlow.pk' },
  applicationName: 'EduFlow', appleWebApp: { capable: true, title: 'EduFlow', statusBarStyle: 'black' }, icons: { apple: '/icon-180.png' },
  description: 'Attendance, fees, exams, timetables and parent updates in one simple system for Pakistani schools and colleges.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0b1120' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" style={themeVars('indigo', 'dark') as CSSProperties} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="antialiased text-slate-100">
        <div id="root">{children}<Overlays /></div>
        <div id="printableArea" />
      </body>
    </html>
  );
}
