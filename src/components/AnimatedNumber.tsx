import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  padZero?: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Smooth GPU-friendly RAF count-up number.
 * Falls back instantly to the final value when prefers-reduced-motion is enabled.
 */
export function AnimatedNumber({
  value,
  padZero = 0,
  suffix = '',
  durationMs = 750,
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      // easeOutExpo
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setDisplay(Math.round(from + (value - from) * eased));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  const text = padZero > 0 ? String(display).padStart(padZero, '0') : String(display);
  return (
    <span className={className}>
      {text}
      {suffix}
    </span>
  );
}
