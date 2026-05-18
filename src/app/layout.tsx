import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WebRTC Video Chat',
  description: 'Mesh Topology Video Chat Application',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}