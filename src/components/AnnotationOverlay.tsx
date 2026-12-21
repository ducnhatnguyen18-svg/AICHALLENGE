import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Highlighter, MousePointer2, PenLine, Undo2 } from 'lucide-react';

type DrawTool = 'pointer' | 'pen' | 'highlighter';

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  tool: 'pen' | 'highlighter';
  color: string;
  size: number;
  points: StrokePoint[];
}

interface AnnotationOverlayProps {
  active: boolean;
}

const COLORS = [
  { id: 'red', hex: '#DC2626', label: 'Đỏ' },
  { id: 'blue', hex: '#1D4ED8', label: 'Xanh' },
  { id: 'amber', hex: '#D97706', label: 'Cam' },
  { id: 'dark', hex: '#0F172A', label: 'Đen' },
];

export function AnnotationOverlay({ active }: AnnotationOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const currentStrokeRef = useRef<Stroke | null>(null);
  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState<string>(COLORS[0].hex);
  const [strokeCount, setStrokeCount] = useState(0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const drawOne = (s: Stroke) => {
      if (s.points.length < 2) {
        if (s.points.length === 1) {
          ctx.beginPath();
          ctx.fillStyle = s.color;
          ctx.globalAlpha = s.tool === 'highlighter' ? 0.34 : 0.95;
          ctx.arc(s.points[0].x, s.points[0].y, s.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.globalAlpha = s.tool === 'highlighter' ? 0.34 : 0.95;
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i += 1) {
        const prev = s.points[i - 1];
        const curr = s.points[i];
        const midX = (prev.x + curr.x) / 2;
        const midY = (prev.y + curr.y) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    };

    for (const stroke of strokesRef.current) drawOne(stroke);
    if (currentStrokeRef.current) drawOne(currentStrokeRef.current);

    ctx.restore();
  }, []);

  useEffect(() => {
    if (!active) {
      strokesRef.current = [];
      currentStrokeRef.current = null;
      setStrokeCount(0);
      setTool('pen');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;

    const resize = () => {
      if (!canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      redraw();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, [active, redraw]);

  if (!active) return null;

  const getLocalPos = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'pointer') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLocalPos(e);
    currentStrokeRef.current = {
      tool,
      color,
      size: tool === 'highlighter' ? 18 : 3.5,
      points: [pt],
    };
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current) return;
    const pt = getLocalPos(e);
    currentStrokeRef.current.points.push(pt);
    redraw();
  };

  const handlePointerUp = () => {
    if (!currentStrokeRef.current) return;
    strokesRef.current.push(currentStrokeRef.current);
    currentStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setStrokeCount(0);
    redraw();
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute inset-0 z-20 touch-none ${
          tool === 'pointer' ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'
        }`}
      />

      {/* Floating Annotation Toolbar */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-1 rounded-xl border border-slate-300 bg-white/95 p-1.5 shadow-lg">
        <button
          type="button"
          onClick={() => setTool('pointer')}
          title="Xoay mô hình 3D"
          aria-label="Chế độ xoay 3D"
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
            tool === 'pointer'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <MousePointer2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Xoay 3D</span>
        </button>

        <button
          type="button"
          onClick={() => setTool('pen')}
          title="Bút vẽ chú thích"
          aria-label="Bút vẽ chú thích"
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
            tool === 'pen'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <PenLine className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Bút</span>
        </button>

        <button
          type="button"
          onClick={() => setTool('highlighter')}
          title="Bút dạ quang"
          aria-label="Bút dạ quang"
          className={`inline-flex items-center justify-center rounded-lg p-1.5 transition-colors ${
            tool === 'highlighter'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Highlighter className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-5 w-px bg-slate-200" aria-hidden="true" />

        <div className="flex items-center gap-1 px-0.5">
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              title={`Màu ${c.label}`}
              aria-label={`Chọn màu ${c.label}`}
              onClick={() => {
                setColor(c.hex);
                if (tool === 'pointer') setTool('pen');
              }}
              className={`h-5 w-5 rounded-full transition-transform ${
                color === c.hex && tool !== 'pointer'
                  ? 'scale-110 ring-2 ring-slate-900 ring-offset-1'
                  : 'border border-slate-300'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>

        <span className="mx-0.5 h-5 w-px bg-slate-200" aria-hidden="true" />

        <button
          type="button"
          onClick={handleUndo}
          disabled={strokeCount === 0}
          title="Hoàn tác nét vừa vẽ"
          aria-label="Hoàn tác"
          className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={strokeCount === 0}
          title="Xóa hết nét vẽ"
          aria-label="Xóa hết nét vẽ"
          className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-35"
        >
          <Eraser className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );
}
