'use client';
import { useEffect } from 'react';
export default function ServiceWorkerRegister() {
  useEffect(() => {
    // Production only: a cache-first worker would serve stale files during `npm run dev`.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('/sw.js').catch(error => console.error('Service worker registration failed', error));
    }
  }, []);
  return null;
}
