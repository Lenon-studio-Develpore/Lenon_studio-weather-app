import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hava Durumu Pro',
  description: 'OpenWeatherMap API kullanan kaliteli hava durumu uygulamasÄ±',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
