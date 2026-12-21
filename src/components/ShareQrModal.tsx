import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Link2,
  Maximize2,
  QrCode,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  buildShareSceneUrl,
  getSavedQrBaseOrigin,
  isPrivateDevHost,
  saveQrBaseOrigin,
} from '../lib/sceneShare';
import type { SharedSceneState } from '../types/instructor';
import type { ModuleDef } from '../types/math';
import { QrCodeImage } from './QrCodeImage';

interface ShareQrModalProps {
  open: boolean;
  sceneState: SharedSceneState;
  module: ModuleDef;
  hasExactPose: boolean;
  onClose: () => void;
}

export function ShareQrModal({
  open,
  sceneState,
  module,
  hasExactPose,
  onClose,
}: ShareQrModalProps) {
  const [baseOriginInput, setBaseOriginInput] = useState<string>(() => getSavedQrBaseOrigin());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setZoomed(false);
    setBaseOriginInput(getSavedQrBaseOrigin());
  }, [open]);

  const shareUrl = useMemo(
    () => buildShareSceneUrl(sceneState, baseOriginInput || undefined),
    [sceneState, baseOriginInput],
  );

  const isDevLink = isPrivateDevHost(shareUrl);

  const handleBaseOriginChange = (val: string) => {
    setBaseOriginInput(val);
    saveQrBaseOrigin(val);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `mathhelp-${module.id}.png`;
    link.click();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.button
            type="button"
            aria-label="Đóng cửa sổ chia sẻ"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Chia sẻ kịch bản 3D bằng Link hoặc Mã QR"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-slate-900">
                  <QrCode className="h-5 w-5 text-blue-700" />
                  <h2 className="font-display text-base font-bold">Chia sẻ kịch bản 3D</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Quét mã để mở đúng mô hình và góc nhìn hiện tại (không cần máy chủ).
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4">
              <button
                type="button"
                onClick={() => setZoomed(true)}
                title="Bấm để phóng to mã QR cho máy chiếu"
                className="group relative rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs transition-transform hover:scale-[1.01]"
              >
                <QrCodeImage
                  value={shareUrl}
                  alt={`Mã QR mở mô phỏng ${module.title}`}
                  onDataUrl={setQrDataUrl}
                  className="h-64 w-64 rounded-md"
                />
                <span className="mt-1 flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500 group-hover:text-slate-800">
                  <Maximize2 className="h-3 w-3" />
                  <span>Bấm để phóng to khi chiếu trên lớp</span>
                </span>
              </button>

              <div className="mt-2.5 text-center">
                <p className="text-xs font-semibold text-slate-900">
                  Bài {module.code}: {module.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {sceneState.customFormula ? `f = ${sceneState.customFormula} · ` : ''}
                  {hasExactPose ? 'Đúng góc camera hiện tại · ' : ''}
                  {shareUrl.length} ký tự
                </p>
              </div>
            </div>

            {isDevLink && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Bạn đang mở trên đường dẫn xem trước riêng tư (<strong>ais-dev</strong>). Điện thoại khác quét vào có thể bị chặn đăng nhập. Hãy xuất bản (Publish) ứng dụng rồi dán link công khai vào ô bên dưới.
                </span>
              </div>
            )}

            <div className="mt-3">
              <label
                htmlFor="qr-base-origin"
                className="block text-[11px] font-semibold text-slate-700"
              >
                Tên miền công khai cho mã QR (tùy chọn)
              </label>
              <input
                id="qr-base-origin"
                type="url"
                value={baseOriginInput}
                onChange={(e) => handleBaseOriginChange(e.target.value)}
                placeholder="VD: https://ten-mien-cua-ban.app"
                spellCheck={false}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-800 outline-none focus:border-slate-400"
              />
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
              <Link2 className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-slate-700 outline-none"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0F172A] text-white hover:bg-slate-800'
                }`}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Đã sao chép!' : 'Sao chép liên kết'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>Tải ảnh QR</span>
              </button>
            </div>
          </motion.div>

          {/* Fullscreen Zoomed QR Overlay for Projectors */}
          {zoomed && (
            <div
              className="fixed inset-0 z-60 flex flex-col items-center justify-center bg-white p-6"
              role="dialog"
              aria-modal="true"
              aria-label="Phóng to mã QR"
            >
              <p className="font-display text-lg font-bold text-slate-900">
                Bài {module.code}: {module.title}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Đưa camera điện thoại vào mã QR để mở mô hình 3D
              </p>
              <div className="mt-5 rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm">
                <QrCodeImage
                  value={shareUrl}
                  alt={`Mã QR phóng to ${module.title}`}
                  className="h-[min(72vw,420px)] w-[min(72vw,420px)]"
                />
              </div>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
                <span>Thu nhỏ</span>
              </button>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
