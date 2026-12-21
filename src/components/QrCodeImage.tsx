import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AlertCircle } from 'lucide-react';

interface QrCodeImageProps {
  value: string;
  alt: string;
  className?: string;
  onDataUrl?: (dataUrl: string) => void;
}

/**
 * Renders a razor-sharp, ISO-compliant QR code (4-module quiet zone, pure black/white,
 * integer pixel scale + pixelated rendering) so phone cameras scan reliably from screens & projectors.
 */
export function QrCodeImage({ value, alt, className = '', onDataUrl }: QrCodeImageProps) {
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!value) {
      setDataUrl('');
      setError(null);
      return;
    }
    let active = true;
    setError(null);
    // Use level 'L' for longer URLs so QR modules stay larger & easier to scan on mobile cameras
    const ecc = value.length > 90 ? 'L' : 'M';
    QRCode.toDataURL(value, {
      scale: 10,
      margin: 4,
      errorCorrectionLevel: ecc,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        onDataUrl?.(url);
      })
      .catch(() => {
        if (!active) return;
        setDataUrl('');
        setError('Liên kết quá dài hoặc không hợp lệ để tạo mã QR.');
        onDataUrl?.('');
      });

    return () => {
      active = false;
    };
  }, [value, onDataUrl]);

  if (error) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-700 ${className}`}
      >
        <AlertCircle className="h-5 w-5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-xs text-slate-400 ${className}`}
      >
        Đang tạo mã QR...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      className={`block bg-white object-contain [image-rendering:pixelated] ${className}`}
    />
  );
}
