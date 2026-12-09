import { useEffect, useState } from 'react';

/**
 * Ticker waktu real-time agar skor prioritas dan label tenggat
 * diperbarui otomatis tanpa memuat ulang halaman.
 */
export function useNow(intervalMs: number = 30000): number {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return now;
}
