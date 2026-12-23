import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Parlay Analytics',
  description: 'Analisis Pertandingan & Parlay Builder',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased bg-slate-900 text-white">
        {children}
      </body>
    </html>
  );
}