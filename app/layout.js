import './globals.css';

export const metadata = { title: 'G-TEC HRMS', description: 'Human Resource Management System for G-TEC Education', icons: { icon: '/logo.png' }, manifest: '/manifest.webmanifest' };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#004282' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* PRD 7.14: Nippo for headings, Aspekta for body, Inter as fallback. Self-host the licensed files in production. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://api.fontshare.com/v2/css?f[]=nippo@400,500,700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
