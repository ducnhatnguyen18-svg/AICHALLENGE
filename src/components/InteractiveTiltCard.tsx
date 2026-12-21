import { CSSProperties, PointerEvent, ReactNode, useEffect, useRef, useState } from 'react';

interface InteractiveTiltCardProps {
  children: ReactNode;
  className?: string;
  accentColor?: string;
  maxTiltDeg?: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(29, 78, 216, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Lightweight GPU-accelerated 3D tilt + radial spotlight card.
 * Updates DOM transform/CSS variables directly via ref to avoid React re-renders.
 * Respects coarse pointers (mobile) and prefers-reduced-motion automatically.
 */
export function InteractiveTiltCard({
  children,
  className = '',
  accentColor = '#1D4ED8',
  maxTiltDeg = 4.2,
}: InteractiveTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const [canTilt, setCanTilt] = useState(false);

  useEffect(() => {
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setCanTilt(hoverQuery.matches && !motionQuery.matches);
    sync();
    hoverQuery.addEventListener('change', sync);
    motionQuery.addEventListener('change', sync);
    return () => {
      hoverQuery.removeEventListener('change', sync);
      motionQuery.removeEventListener('change', sync);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || !canTilt) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = Math.max(0, Math.min(1, x / rect.width));
    const py = Math.max(0, Math.min(1, y / rect.height));
    const rotY = (px - 0.5) * maxTiltDeg * 2;
    const rotX = (0.5 - py) * maxTiltDeg * 2;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);
      el.style.transition =
        'transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease, border-color 0.28s ease';
      el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`;
    });
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    cancelAnimationFrame(rafRef.current);
    el.style.transition =
      'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease, border-color 0.3s ease';
    el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  const style: CSSProperties = {
    '--spot-color': hexToRgba(accentColor, 0.1),
  } as CSSProperties;

  return (
    <div
      ref={cardRef}
      style={style}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`spotlight-card ${className}`}
    >
      {children}
    </div>
  );
}
