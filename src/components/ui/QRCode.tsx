import { useEffect, useState } from 'react';
import QRCodeLib from 'qrcode';

interface QRCodeProps {
  value: string;
  size?: number;
  className?: string;
}

export function QRCode({ value, size = 200, className = '' }: QRCodeProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCodeLib.toDataURL(value, {
      width: Math.max(160, size * 2),
      margin: 1,
      color: { dark: '#142B46', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div className={`inline-block rounded-xl bg-white p-3 ${className}`} style={{ width: size + 24, height: size + 24 }}>
      {src ? (
        <img src={src} alt="" width={size} height={size} className="block" />
      ) : (
        <div className="skeleton rounded-lg" style={{ width: size, height: size }} />
      )}
    </div>
  );
}

export async function qrDataUrl(value: string, width = 800) {
  return QRCodeLib.toDataURL(value, {
    width,
    margin: 2,
    color: { dark: '#142B46', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
}
