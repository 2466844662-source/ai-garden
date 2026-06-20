import type { Metadata } from 'next';
import { I18nProvider } from '@/lib/i18n';
import './globals.css';

export const metadata: Metadata = {
  title: 'Garden AI - Design Your Perfect Garden',
  description:
    'Upload a photo of your garden and get AI-powered planting suggestions, layout guidance, and redesign previews.',
  icons: {
    icon: '/garden-ai-logo.svg',
    shortcut: '/garden-ai-logo.svg',
    apple: '/garden-ai-logo.svg',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="font-sans">
      <body>
        <I18nProvider>
          <div className="min-h-dvh bg-app-bg text-app-text">
            {children}
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
