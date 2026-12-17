import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CloudStorage',
  description: 'Sistem Pengelolaan Bucket Storage',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
