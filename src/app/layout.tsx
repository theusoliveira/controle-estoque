import type { Metadata, Viewport } from 'next';
import { Inter, IBM_Plex_Mono } from 'next/font/google';
import { ToastProvider } from '@/components/ui/toast';
import { ConfirmProvider } from '@/components/ui/confirm-dialog';
import { PwaUpdater } from '@/components/features/pwa-updater';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap' });
const ledgerMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-ledger-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { template: '%s | EstoqueApp', default: 'EstoqueApp' },
  description: 'Sistema de controle de estoque',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'EstoqueApp',
  },
  icons: {
    icon: '/icons/icon-192x192.png',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0d6e60',
  width: 'device-width',
  initialScale: 1,
  // Sem maximumScale/userScalable: 1 travados — bloquear zoom impede que
  // pessoas com baixa visão ampliem a tela (WCAG 1.4.4 Resize Text).
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.className} ${ledgerMono.variable}`}>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased">
        <ToastProvider>
          <ConfirmProvider>
            {children}
            <PwaUpdater />
          </ConfirmProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
