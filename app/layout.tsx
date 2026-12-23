import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/nunito';
import '@fontsource-variable/baloo-bhaijaan-2';
import './globals.css';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';

export const metadata: Metadata = { title: 'We Still Have Time ♡', description: 'A little space for everything you still have time for.', manifest: '/manifest.json', appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Still Time' }, icons: { apple: '/icons/apple-touch-icon.png', icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] } };
export const viewport: Viewport = { themeColor: '#FFE4EC', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Light is the default; only an explicit choice switches to night, before first paint.
const themeScript = `try{if(localStorage.getItem('wsht-theme')==='dark'){document.documentElement.dataset.theme='dark';var m=document.querySelector('meta[name="theme-color"]');if(m)m.content='#2E1E2B'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning>{/* Extensions such as ColorZilla add attributes to <body> before React loads. This covers this element only, not its children. */}<body suppressHydrationWarning><script dangerouslySetInnerHTML={{ __html: themeScript }} />{children}<ServiceWorkerRegister /></body></html>;
}
