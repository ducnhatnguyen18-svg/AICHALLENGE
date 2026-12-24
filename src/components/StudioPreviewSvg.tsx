import { useMemo } from 'react';
import { compileSafeExpr, evalNumericExpr } from '../lib/safeExpr';
import type { CustomLabSpec } from '../types/customLab';

interface StudioPreviewSvgProps {
  spec: CustomLabSpec;
  className?: string;
}

const W = 320;
const H = 200;
const CX = W / 2;
const CY = H / 2 + 12;

function isoProject(x: number, y: number, z: number, scale = 30): [number, number] {
  const sx = CX + (x - y) * 0.866 * scale;
  const sy = CY + (x + y) * 0.42 * scale - z * scale * 0.92;
  return [sx, sy];
}

function clampZ(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-2.6, Math.min(2.6, v));
}

export function StudioPreviewSvg({ spec, className = '' }: StudioPreviewSvgProps) {
  const paths = useMemo(() => {
    const varsBase: Record<string, number> = {};
    for (const p of spec.parameters ?? []) {
      varsBase[p.key] = p.defaultValue;
    }
    const paramKeys = (spec.parameters ?? []).map((p) => p.key);
    const xMin = Number.isFinite(spec.scene?.xMin) ? spec.scene.xMin : -2.2;
    const xMax = Number.isFinite(spec.scene?.xMax) ? spec.scene.xMax : 2.2;
    const yMin = Number.isFinite(spec.scene?.yMin) ? spec.scene.yMin : -2.2;
    const yMax = Number.isFinite(spec.scene?.yMax) ? spec.scene.yMax : 2.2;
    const span = Math.max(2, Math.max(Math.abs(xMin), Math.abs(xMax), Math.abs(yMin), Math.abs(yMax)));
    const scale = 68 / span;

    const result: Array<{ d: string; color: string; width: number; opacity: number; fill?: string }> = [];

    // Subtle isometric floor grid
    const gridSteps = 4;
    for (let i = -gridSteps; i <= gridSteps; i++) {
      const t = (i / gridSteps) * span;
      const [x1, y1] = isoProject(t, -span, -1.2, scale);
      const [x2, y2] = isoProject(t, span, -1.2, scale);
      result.push({
        d: `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`,
        color: '#94A3B8',
        width: 0.65,
        opacity: 0.25,
      });
      const [x3, y3] = isoProject(-span, t, -1.2, scale);
      const [x4, y4] = isoProject(span, t, -1.2, scale);
      result.push({
        d: `M${x3.toFixed(1)},${y3.toFixed(1)} L${x4.toFixed(1)},${y4.toFixed(1)}`,
        color: '#94A3B8',
        width: 0.65,
        opacity: 0.25,
      });
    }

    for (const el of (spec.scene?.elements ?? []).slice(0, 6)) {
      try {
        if (el.type === 'surface3d') {
          const compiled = compileSafeExpr(el.expr, ['x', 'y', ...paramKeys]);
          if (!compiled) continue;
          const lines = 9;
          const samples = 20;
          for (let i = 0; i <= lines; i++) {
            const x = xMin + (i / lines) * (xMax - xMin);
            const pts: string[] = [];
            for (let j = 0; j <= samples; j++) {
              const y = yMin + (j / samples) * (yMax - yMin);
              const z = clampZ(compiled({ ...varsBase, x, y }));
              const [px, py] = isoProject(x, y, z, scale);
              pts.push(`${j === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
            }
            result.push({
              d: pts.join(' '),
              color: el.color || '#1D4ED8',
              width: 1.05,
              opacity: 0.52,
            });
          }
          for (let j = 0; j <= lines; j++) {
            const y = yMin + (j / lines) * (yMax - yMin);
            const pts: string[] = [];
            for (let i = 0; i <= samples; i++) {
              const x = xMin + (i / samples) * (xMax - xMin);
              const z = clampZ(compiled({ ...varsBase, x, y }));
              const [px, py] = isoProject(x, y, z, scale);
              pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
            }
            result.push({
              d: pts.join(' '),
              color: '#0F766E',
              width: 0.9,
              opacity: 0.42,
            });
          }
        } else if (el.type === 'parametricCurve3d') {
          const cxFn = compileSafeExpr(el.xExpr, ['t', ...paramKeys]);
          const cyFn = compileSafeExpr(el.yExpr, ['t', ...paramKeys]);
          const czFn = compileSafeExpr(el.zExpr, ['t', ...paramKeys]);
          if (!cxFn || !cyFn || !czFn) continue;
          const tMin = Number.isFinite(el.tMin) ? el.tMin : -3.14;
          const tMax = Number.isFinite(el.tMax) ? el.tMax : 3.14;
          const steps = 110;
          const pts: string[] = [];
          for (let i = 0; i <= steps; i++) {
            const t = tMin + (i / steps) * (tMax - tMin);
            const env = { ...varsBase, t };
            const x = clampZ(cxFn(env));
            const y = clampZ(cyFn(env));
            const z = clampZ(czFn(env));
            const [px, py] = isoProject(x, y, z, scale);
            pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
          }
          result.push({
            d: pts.join(' '),
            color: el.color || '#E11D48',
            width: 2.1,
            opacity: 0.92,
          });
        } else if (el.type === 'curve2d') {
          const cFn = compileSafeExpr(el.expr, ['x', ...paramKeys]);
          if (!cFn) continue;
          const a = evalNumericExpr(el.xMin ?? String(xMin), varsBase, paramKeys, xMin);
          const b = evalNumericExpr(el.xMax ?? String(xMax), varsBase, paramKeys, xMax);
          const steps = 70;
          const pts: string[] = [];
          for (let i = 0; i <= steps; i++) {
            const x = a + (i / steps) * (b - a);
            const z = clampZ(cFn({ ...varsBase, x }));
            const [px, py] = isoProject(x, 0, z, scale);
            pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
          }
          result.push({
            d: pts.join(' '),
            color: el.color || '#0F766E',
            width: 2,
            opacity: 0.9,
          });
        } else if (el.type === 'vector3d') {
          const ox = evalNumericExpr(el.origin[0], varsBase, paramKeys, 0);
          const oy = evalNumericExpr(el.origin[1], varsBase, paramKeys, 0);
          const oz = evalNumericExpr(el.origin[2], varsBase, paramKeys, 0);
          const ex = evalNumericExpr(el.end[0], varsBase, paramKeys, 1);
          const ey = evalNumericExpr(el.end[1], varsBase, paramKeys, 0);
          const ez = evalNumericExpr(el.end[2], varsBase, paramKeys, 0);
          const [x1, y1] = isoProject(ox, oy, oz, scale);
          const [x2, y2] = isoProject(ex, ey, ez, scale);
          result.push({
            d: `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`,
            color: el.color || '#B45309',
            width: 2.2,
            opacity: 0.9,
          });
        } else if (el.type === 'revolution3d') {
          const rFn = compileSafeExpr(el.expr, ['x', ...paramKeys]);
          if (!rFn) continue;
          const a = evalNumericExpr(el.aExpr, varsBase, paramKeys, -1.5);
          const b = evalNumericExpr(el.bExpr, varsBase, paramKeys, 1.5);
          const rings = 7;
          for (let i = 0; i <= rings; i++) {
            const x = a + (i / rings) * (b - a);
            const r = Math.min(2.2, Math.abs(rFn({ ...varsBase, x })));
            const pts: string[] = [];
            for (let j = 0; j <= 24; j++) {
              const ang = (j / 24) * Math.PI * 2;
              const [px, py] = isoProject(x, Math.cos(ang) * r, Math.sin(ang) * r, scale);
              pts.push(`${j === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
            }
            result.push({
              d: pts.join(' '),
              color: el.color || '#0F766E',
              width: 1.25,
              opacity: 0.65,
            });
          }
        } else if (el.type === 'plane3d') {
          const z0 = evalNumericExpr(el.dExpr, varsBase, paramKeys, 0);
          const [p1x, p1y] = isoProject(-1.8, -1.8, clampZ(z0), scale);
          const [p2x, p2y] = isoProject(1.8, -1.8, clampZ(z0), scale);
          const [p3x, p3y] = isoProject(1.8, 1.8, clampZ(z0), scale);
          const [p4x, p4y] = isoProject(-1.8, 1.8, clampZ(z0), scale);
          result.push({
            d: `M${p1x.toFixed(1)},${p1y.toFixed(1)} L${p2x.toFixed(1)},${p2y.toFixed(1)} L${p3x.toFixed(1)},${p3y.toFixed(1)} L${p4x.toFixed(1)},${p4y.toFixed(1)} Z`,
            color: el.color || '#1D4ED8',
            width: 0.9,
            opacity: 0.28,
            fill: el.color || '#1D4ED8',
          });
        }
      } catch {
        // Ignore single malformed preview element gracefully
      }
    }

    return result;
  }, [spec]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`h-full w-full bg-[#EEF2F6] dark:bg-slate-900 ${className}`}
      role="img"
      aria-label={`Minh họa hình học của ${spec.title}`}
    >
      {paths.map((item, idx) => (
        <path
          key={idx}
          d={item.d}
          stroke={item.color}
          strokeWidth={item.width}
          strokeOpacity={item.opacity}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={item.fill ?? 'none'}
          fillOpacity={item.fill ? 0.14 : 0}
        />
      ))}
    </svg>
  );
}
