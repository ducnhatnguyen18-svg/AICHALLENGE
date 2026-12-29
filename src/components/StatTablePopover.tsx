import React, { useMemo, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import {
  chiSqInvUpper,
  normalInvCdf,
  normalPdf,
  studentTInvUpper,
} from '../lib/probMath';

interface StatTablePopoverProps {
  open: boolean;
  onClose: () => void;
}

export const StatTablePopover: React.FC<StatTablePopoverProps> = ({
  open,
  onClose,
}) => {
  const [alpha, setAlpha] = useState(0.05);
  const [df, setDf] = useState(15);

  const values = useMemo(() => {
    const safeAlpha = Math.max(0.001, Math.min(0.49, alpha));
    const safeDf = Math.max(1, Math.min(120, Math.round(df)));
    return {
      zHalf: normalInvCdf(1 - safeAlpha / 2),
      zOne: normalInvCdf(1 - safeAlpha),
      tHalf: studentTInvUpper(safeAlpha / 2, safeDf),
      tOne: studentTInvUpper(safeAlpha, safeDf),
      chiRight: chiSqInvUpper(safeAlpha, safeDf),
    };
  }, [alpha, df]);

  const svgPaths = useMemo(() => {
    const W = 280;
    const H = 96;
    const baseY = 82;
    const zMax = 3.6;
    const zCut = Math.min(3.5, values.zHalf);
    const toX = (z: number) => ((z + zMax) / (2 * zMax)) * W;
    const toY = (pdf: number) => baseY - pdf * 165;

    let curveD = '';
    let leftTailD = `M ${toX(-zMax)} ${baseY}`;
    let rightTailD = `M ${toX(zCut)} ${baseY}`;

    for (let i = 0; i <= 80; i++) {
      const z = -zMax + (i / 80) * (2 * zMax);
      const x = toX(z);
      const y = toY(normalPdf(z));
      curveD += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      if (z <= -zCut) leftTailD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      if (z >= zCut) rightTailD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    leftTailD += ` L ${toX(-zCut).toFixed(1)} ${baseY} Z`;
    rightTailD += ` L ${toX(zMax).toFixed(1)} ${baseY} Z`;
    return { curveD, leftTailD, rightTailD, baseY, W, H, cutX: toX(zCut) };
  }, [values.zHalf]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-[#7C3AED]">
              <Calculator className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Tra bảng động Z / t / χ²
              </h3>
              <p className="text-[11px] text-slate-500">
                Thay thế bảng phụ lục A.3, A.4, A.5
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Confidence quick presets */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {[
            { label: '90% (α=0.10)', a: 0.1 },
            { label: '95% (α=0.05)', a: 0.05 },
            { label: '98% (α=0.02)', a: 0.02 },
            { label: '99% (α=0.01)', a: 0.01 },
          ].map((p) => (
            <button
              key={p.a}
              type="button"
              onClick={() => setAlpha(p.a)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                Math.abs(alpha - p.a) < 0.001
                  ? 'border-[#7C3AED] bg-violet-50 text-[#7C3AED]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Inputs */}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-slate-700">
            Mức ý nghĩa α
            <input
              type="number"
              min={0.001}
              max={0.49}
              step={0.005}
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value) || 0.05)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-[#7C3AED] focus:outline-none"
            />
          </label>
          <label className="text-xs font-medium text-slate-700">
            Bậc tự do ν
            <input
              type="number"
              min={1}
              max={120}
              step={1}
              value={df}
              onChange={(e) => setDf(Number(e.target.value) || 1)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-[#7C3AED] focus:outline-none"
            />
          </label>
        </div>

        {/* Inline SVG tail curve */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3">
          <svg
            viewBox={`0 0 ${svgPaths.W} ${svgPaths.H}`}
            className="h-24 w-full"
            aria-label="Biểu đồ hai đuôi xác suất"
          >
            <line
              x1={0}
              y1={svgPaths.baseY}
              x2={svgPaths.W}
              y2={svgPaths.baseY}
              stroke="#CBD5E1"
              strokeWidth={1}
            />
            <path d={svgPaths.leftTailD} fill="#7C3AED" fillOpacity={0.3} />
            <path d={svgPaths.rightTailD} fill="#7C3AED" fillOpacity={0.3} />
            <path
              d={svgPaths.curveD}
              fill="none"
              stroke="#7C3AED"
              strokeWidth={2}
            />
            <text
              x={svgPaths.cutX}
              y={svgPaths.baseY + 11}
              textAnchor="middle"
              fontSize={9}
              fill="#6D28D9"
              fontFamily="monospace"
            >
              +{values.zHalf.toFixed(2)}
            </text>
          </svg>
          <div className="mt-1 text-center text-[10px] text-slate-500">
            Hai đuôi α/2 = {(alpha / 2).toFixed(4)} · Độ tin cậy {((1 - alpha) * 100).toFixed(1)}%
          </div>
        </div>

        {/* Values grid */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[10px] text-slate-500">z_(α/2) (2 phía)</div>
            <div className="font-mono text-sm font-semibold text-[#7C3AED]">
              {values.zHalf.toFixed(4)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[10px] text-slate-500">z_α (1 phía)</div>
            <div className="font-mono text-sm font-semibold text-slate-800">
              {values.zOne.toFixed(4)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[10px] text-slate-500">
              t_(α/2; ν={Math.round(df)})
            </div>
            <div className="font-mono text-sm font-semibold text-[#7C3AED]">
              {values.tHalf.toFixed(4)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[10px] text-slate-500">
              χ²_(α; ν={Math.round(df)})
            </div>
            <div className="font-mono text-sm font-semibold text-slate-800">
              {values.chiRight.toFixed(3)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
