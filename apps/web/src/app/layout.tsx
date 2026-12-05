import type { Metadata, Viewport } from 'next';
import { colors } from '@tomodachi/design-tokens';
import { GlassDefs } from '@/components/glass';
import { RegisterServiceWorker } from '@/components/pwa';
import { Providers } from '@/lib/providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Tomodachi', template: '%s · Tomodachi' },
  description: 'Le réseau social des otakus : guilds, nakama, versus, watch parties et arcs de saison.',
  applicationName: 'Tomodachi',
  appleWebApp: { capable: true, title: 'Tomodachi', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: colors.light.background },
    { media: '(prefers-color-scheme: dark)', color: colors.dark.background },
  ],
};

// Clair par défaut. Le mode sombre choisi dans Paramètres est appliqué avant le premier rendu, sans flash.
const themeScript = `try{if(localStorage.getItem('tomo-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-background text-ink">
        <GlassDefs />
        <Providers>{children}</Providers>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
