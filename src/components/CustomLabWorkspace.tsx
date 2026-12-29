import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Grid,
  HelpCircle,
  Maximize2,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildCustomLabShareUrl,
  getTopicBadgeClass,
  getTopicLabel,
} from '../lib/customLabLibrary';
import { getSavedQrBaseOrigin, isPrivateDevHost } from '../lib/sceneShare';
import {
  buildCustomLabDefaultCamera,
  buildCustomLabScene,
  computeCustomLabMetrics,
} from '../three/buildCustomLabScene';
import { disposeObject3D } from '../three/helpers';
import {
  addMisconceptionTag,
  loadStudyStats,
  saveStudyStats,
  syncStudyStatToCloud,
  type StudyStatsMap,
} from '../lib/studyStats';
import { useAppPreferences } from '../contexts/AppContext';
import type { CustomLabSpec } from '../types/customLab';
import type { ModuleId, ParamValues } from '../types/math';
import { ErrorBoundary } from './ErrorBoundary';
import { MathFormula } from './MathFormula';
import { QrCodeImage } from './QrCodeImage';

interface CustomLabWorkspaceProps {
  lab: CustomLabSpec;
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (lab: CustomLabSpec) => void;
  onOpenOmnibox: () => void;
  onOpenLibrary: () => void;
  onMisconceptionRecorded?: (nextStats: StudyStatsMap) => void;
}

function mapCustomLabToModuleId(lab: CustomLabSpec): ModuleId | null {
  const text = [lab.title, lab.summary, lab.problemStatement, lab.mainFormulaLatex]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (lab.topic === 'linear-algebra') {
    if (/svd|giá trị kỳ dị|singular/.test(text)) return 'la-svd';
    if (/trị riêng|vectơ riêng|vector riêng|eigen/.test(text)) return 'la-eigen';
    if (/bình phương nhỏ nhất|least square|hồi quy/.test(text)) return 'la-least-squares';
    if (/trực giao|hình chiếu|gram-schmidt|orthogonal|projection/.test(text)) return 'la-orthogonal';
    if (/cơ sở|độc lập tuyến tính|hạng ma trận|basis|span/.test(text)) return 'la-basis';
    if (/hệ phương trình|khử gauss|cramer|ax\s*=\s*b/.test(text)) return 'la-systems';
    if (/biến đổi tuyến tính|định thức|\bdet\b|ma trận|transform/.test(text)) return 'la-transform';
    if (/vectơ|vector|tích có hướng|tích vô hướng|cross product|dot product/.test(text)) return 'la-vectors';
    return null;
  }

  if (lab.topic === 'calculus-1') {
    if (/taylor|maclaurin|chuỗi lũy thừa/.test(text)) return 'c1-taylor';
    if (/tròn xoay|khối xoay|revolution/.test(text)) return 'c1-revolution';
    if (/riemann|tích phân|diện tích hình phẳng|integral/.test(text)) return 'c1-riemann';
    if (/đạo hàm|tiếp tuyến|giới hạn|derivative|tangent|limit/.test(text)) return 'c1-derivative';
    return null;
  }

  if (lab.topic === 'calculus-2') {
    if (/cực trị|yên ngựa|hessian|saddle|extrema/.test(text)) return 'c2-extrema';
    if (/tích phân kép|double integral|∬|tích phân hai lớp/.test(text)) return 'c2-double-integral';
    if (/gradient|đạo hàm theo hướng|mặt phẳng tiếp xúc|tiếp diện|∇/.test(text)) return 'c2-gradient';
    if (/mặt cong|paraboloid|đường mức|contour|surface/.test(text)) return 'c2-surface';
    return null;
  }

  return null;
}

const detectSoftwareGl = (): boolean => {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

function getInitialParams(lab: CustomLabSpec): ParamValues {
  const out: ParamValues = {};
  for (const p of lab.parameters ?? []) {
    out[p.key] = Number.isFinite(p.defaultValue) ? p.defaultValue : (p.min + p.max) / 2;
  }
  return out;
}

type DeckTab = 'controls' | 'solution' | 'exercises';

export function CustomLabWorkspace({
  lab,
  isSaved,
  onBack,
  onToggleSave,
  onOpenOmnibox,
  onOpenLibrary,
  onMisconceptionRecorded,
}: CustomLabWorkspaceProps) {
  const { user, settings, effectiveTheme } = useAppPreferences();
  const recordedLabIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const isFlaggedOrRejected =
      lab.source === 'ai-flagged' || lab.verification?.verdict === 'rejected';
    if (!isFlaggedOrRejected || !user?.uid) return;
    if (recordedLabIdsRef.current.has(lab.id)) return;

    const moduleId = mapCustomLabToModuleId(lab);
    if (!moduleId) return;

    recordedLabIdsRef.current.add(lab.id);
    try {
      const detail = lab.verification?.discrepancy_detail?.trim();
      const shortTag = (detail || `Cần kiểm chứng lại: ${lab.title}`).slice(0, 140);
      const current = loadStudyStats();
      const next = addMisconceptionTag(current, moduleId, shortTag);
      saveStudyStats(next);
      onMisconceptionRecorded?.(next);
      const updatedStat = next[moduleId];
      if (updatedStat) {
        void syncStudyStatToCloud(user.uid, moduleId, updatedStat).catch(() => {});
      }
    } catch {
      // Silent side-effect: never block rendering or show errors to user
    }
  }, [lab, user?.uid, onMisconceptionRecorded]);

  const [params, setParams] = useState<ParamValues>(() => getInitialParams(lab));
  const [deckTab, setDeckTab] = useState<DeckTab>('controls');
  const [showGrid, setShowGrid] = useState(settings.showGridByDefault);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ label: string; x: number; y: number } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [expandedHints, setExpandedHints] = useState<Record<number, boolean>>({});
  const [expandedAnswers, setExpandedAnswers] = useState<Record<number, boolean>>({});

  // Share QR modal state
  const [shareOpen, setShareOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [zoomQr, setZoomQr] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<{
    scene: THREE.Scene;
    skyMat: THREE.ShaderMaterial;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    contentGroup: THREE.Group;
    requestRender: () => void;
    transitionTo: (pos: [number, number, number], target: [number, number, number]) => void;
  } | null>(null);

  const animParam = useMemo(
    () => lab.parameters.find((p) => p.key === 't' && p.max > p.min),
    [lab.parameters],
  );

  // Reset local states when lab changes
  useEffect(() => {
    setParams(getInitialParams(lab));
    setIsPlaying(false);
    setDeckTab('controls');
    setExpandedHints({});
    setExpandedAnswers({});
    setSceneError(null);
    setShareOpen(false);
    setShareUrl('');
    setZoomQr(false);
  }, [lab]);

  // Animate t parameter if present
  useEffect(() => {
    if (!isPlaying || !animParam) return;
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setParams((prev) => {
        const cur = prev[animParam.key] ?? animParam.min;
        const range = animParam.max - animParam.min;
        let next = cur + dt * range * 0.42 * settings.animationSpeed;
        if (next >= animParam.max) {
          next = animParam.max;
          setIsPlaying(false);
        }
        return { ...prev, [animParam.key]: Math.round(next * 100) / 100 };
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, animParam, settings.animationSpeed]);

  // Initialize Three.js viewport once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF2F6');
    scene.fog = new THREE.Fog('#ECF1F7', 16, 36);

    const skyGeo = new THREE.SphereGeometry(42, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#E2EAF4') },
        uMid: { value: new THREE.Color('#F2F5F9') },
        uBottom: { value: new THREE.Color('#E6ECF3') },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = h >= 0.0
            ? mix(uMid, uTop, pow(h, 0.75))
            : mix(uMid, uBottom, pow(-h, 0.7));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    const defaultCam = buildCustomLabDefaultCamera(lab);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(...defaultCam.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.95));
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.38);
    keyLight.position.set(6, 9, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.58);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...defaultCam.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.4;
    controls.maxDistance = 18;
    controls.update();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let transitionTarget: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderDirty = false;

        let needsMore = false;
        if (transitionTarget) {
          const factor = isSoftwareGl ? 1 : 1 - Math.exp(-8 * dt);
          camera.position.lerp(transitionTarget.pos, factor);
          controls.target.lerp(transitionTarget.target, factor);
          if (
            camera.position.distanceTo(transitionTarget.pos) < 0.02 &&
            controls.target.distanceTo(transitionTarget.target) < 0.02
          ) {
            camera.position.copy(transitionTarget.pos);
            controls.target.copy(transitionTarget.target);
            transitionTarget = null;
          } else {
            needsMore = true;
          }
        }
        if (controls.update() && !isSoftwareGl) needsMore = true;
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMore)) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const transitionTo = (pos: [number, number, number], target: [number, number, number]) => {
      transitionTarget = {
        pos: new THREE.Vector3(...pos),
        target: new THREE.Vector3(...target),
      };
      requestRender();
    };

    // Hover labels for points/vectors
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let hoverRaf = 0;

    const onPointerDown = () => {
      isDragging = true;
      setHoverInfo(null);
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (isSoftwareGl || isDragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      cancelAnimationFrame(hoverRaf);
      hoverRaf = requestAnimationFrame(() => {
        if (disposed) return;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(contentGroup.children, true);
        let found: string | null = null;
        for (const hit of hits) {
          const lbl = hit.object.userData?.hoverLabel as string | undefined;
          if (lbl) {
            found = lbl;
            break;
          }
        }
        setHoverInfo(found ? { label: found, x: localX, y: localY } : null);
      });
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };

    controls.addEventListener('change', requestRender);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 120);
      const h = Math.max(container.clientHeight, 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    engineRef.current = {
      scene,
      skyMat,
      camera,
      controls,
      contentGroup,
      requestRender,
      transitionTo,
    };

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(hoverRaf);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObject3D(contentGroup);
      envTex.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
    // Intentionally re-init camera default only on unmount; scene rebuild happens below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync 3D studio backdrop with Light / Dark theme
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const isDark = effectiveTheme === 'dark';
    engine.scene.background = new THREE.Color(isDark ? '#0F172A' : '#EEF2F6');
    engine.scene.fog = new THREE.Fog(isDark ? '#0F172A' : '#ECF1F7', 16, 36);
    engine.skyMat.uniforms.uTop.value.set(isDark ? '#0B1220' : '#E2EAF4');
    engine.skyMat.uniforms.uMid.value.set(isDark ? '#162238' : '#F2F5F9');
    engine.skyMat.uniforms.uBottom.value.set(isDark ? '#0E1729' : '#E6ECF3');
    engine.requestRender();
  }, [effectiveTheme]);

  // Reset camera when switching to a different custom lab
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const cam = buildCustomLabDefaultCamera(lab);
    engine.transitionTo(cam.pos, cam.target);
  }, [lab]);

  // Rebuild 3D content whenever lab, params, or grid toggle change
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      disposeObject3D(engine.contentGroup);
      const built = buildCustomLabScene(lab, params, showGrid);
      engine.contentGroup.add(built);
      setSceneError(null);
      engine.requestRender();
    } catch {
      setSceneError('Không thể dựng lại hình 3D với bộ tham số hiện tại.');
    }
  }, [lab, params, showGrid]);

  const metrics = useMemo(() => computeCustomLabMetrics(lab, params), [lab, params]);

  const handleCameraPreset = (preset: 'default' | 'top' | 'front') => {
    const engine = engineRef.current;
    if (!engine) return;
    const def = buildCustomLabDefaultCamera(lab);
    if (preset === 'default') {
      engine.transitionTo(def.pos, def.target);
    } else if (preset === 'top') {
      engine.transitionTo([0.01, 8.8, 0.25], [0, 0, 0]);
    } else {
      engine.transitionTo([0, 1.3, 8.0], [0, 0.3, 0]);
    }
  };

  const handleOpenShareModal = async () => {
    setShareOpen(true);
    setShareError(null);
    setCopied(false);
    setShareLoading(true);
    try {
      const res = await fetch('/api/custom-labs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lab }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setShareError(d.error || 'Chưa tạo được link chia sẻ ngắn.');
        return;
      }
      const data = (await res.json()) as { id: string };
      const url = buildCustomLabShareUrl(data.id, getSavedQrBaseOrigin() || undefined);
      setShareUrl(url);
    } catch {
      setShareError('Mất kết nối máy chủ khi tạo mã QR chia sẻ.');
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareError('Trình duyệt không cho phép copy tự động, hãy chọn link bên trên.');
    }
  };

  const privateHost = isPrivateDevHost(shareUrl || undefined);

  return (
    <div className="flex min-h-[calc(100vh-61px)] flex-col bg-[#F8FAFC] lg:h-[calc(100vh-61px)] lg:overflow-hidden">
      {/* Compact Workspace Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại</span>
          </button>

          <span
            className={`hidden shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${getTopicBadgeClass(lab.topic)}`}
          >
            {getTopicLabel(lab.topic)}
          </span>

          <h1 className="truncate font-display text-sm font-semibold text-slate-900 sm:text-[15px]">
            {lab.title}
          </h1>

          <span
            title={lab.verification?.discrepancy_detail || undefined}
            className={`hidden shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold md:inline-flex ${
              lab.source === 'ai-verified'
                ? 'border-teal-200 bg-teal-50 text-teal-800'
                : lab.source === 'ai-flagged'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : lab.source === 'template'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-sky-200 bg-sky-50 text-sky-800'
            }`}
          >
            {lab.source === 'ai-verified' ? (
              <>
                <ShieldCheck className="h-3 w-3" />
                <span>✓ Đã xác thực bởi 2 AI độc lập</span>
              </>
            ) : lab.source === 'ai-flagged' ? (
              <>
                <AlertTriangle className="h-3 w-3" />
                <span>⚠ Cần giảng viên xem lại</span>
              </>
            ) : (
              <>
                <Sparkles className="h-2.5 w-2.5" />
                <span>{lab.source === 'template' ? 'Mẫu tương tác nhanh' : 'AI dựng 3D'}</span>
              </>
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleSave(lab)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              isSaved
                ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đã lưu</span>
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lưu vào Thư viện</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex whitespace-nowrap"
          >
            <span>Thư viện</span>
          </button>

          <button
            type="button"
            onClick={() => void handleOpenShareModal()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <QrCode className="h-3.5 w-3.5 text-blue-700" />
            <span>Chia sẻ / QR</span>
          </button>

          <button
            type="button"
            onClick={onOpenOmnibox}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden sm:inline">Bài toán khác</span>
            <kbd className="hidden rounded bg-white/15 px-1 py-0.5 font-mono text-[10px] font-medium text-slate-200 lg:inline">
              Ctrl K
            </kbd>
          </button>
        </div>
      </div>

      {/* Main Split: 3D Stage Left + Interactive Deck Right */}
      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        {/* Left: 3D Viewport */}
        <div className="relative h-[420px] shrink-0 overflow-hidden bg-[#EEF2F6] lg:h-auto lg:flex-1">
          <ErrorBoundary
            resetKey={lab.id}
            compact
            title="Lỗi hiển thị mô hình 3D"
            description="Không thể dựng cảnh WebGL cho bài toán này."
            onReset={() => setParams(getInitialParams(lab))}
          >
            <div ref={mountRef} className="h-full w-full" />
          </ErrorBoundary>

          {/* Hover Tooltip */}
          {hoverInfo && (
            <div
              className="pointer-events-none absolute z-20 rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-white shadow"
              style={{
                left: Math.min(hoverInfo.x + 12, 600),
                top: Math.max(hoverInfo.y - 28, 12),
              }}
            >
              {hoverInfo.label}
            </div>
          )}

          {/* Legend Chip (Top-Left) */}
          {lab.legend && lab.legend.length > 0 && (
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[85%] flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-slate-200/90 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-sm">
              {lab.legend.map((item, idx) => (
                <div key={`${item.label}-${idx}`} className="flex items-center gap-1.5 text-[11px] text-slate-700">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium">{item.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Error / WebGL lost overlay */}
          {(contextLost || sceneError) && (
            <div className="absolute inset-x-4 top-16 z-20 mx-auto max-w-sm rounded-xl border border-amber-200 bg-white/95 p-3 text-center text-xs text-amber-800 shadow">
              {contextLost ? 'Đang khôi phục bối cảnh đồ họa 3D…' : sceneError}
            </div>
          )}

          {/* Bottom-Center Dock */}
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-slate-200/90 bg-white/92 p-1.5 shadow-md backdrop-blur-md">
            <button
              type="button"
              onClick={() => handleCameraPreset('default')}
              className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              Phối cảnh
            </button>
            <button
              type="button"
              onClick={() => handleCameraPreset('top')}
              className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              Trên xuống
            </button>
            <button
              type="button"
              onClick={() => handleCameraPreset('front')}
              className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              Chính diện
            </button>
            <span className="mx-0.5 h-4 w-px bg-slate-200" />
            {animParam && (
              <button
                type="button"
                onClick={() => {
                  if (!isPlaying && (params[animParam.key] ?? animParam.min) >= animParam.max - 0.01) {
                    setParams((prev) => ({ ...prev, [animParam.key]: animParam.min }));
                  }
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              title="Bật/tắt lưới tọa độ"
              className={`rounded-lg p-1.5 transition-colors ${
                showGrid ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setParams(getInitialParams(lab));
                handleCameraPreset('default');
              }}
              title="Đặt lại mô hình"
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Controls / Solution / Exercises Deck */}
        <aside className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:w-[400px] lg:border-t-0 lg:border-l xl:w-[430px]">
          {/* Deck Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 p-1.5">
            {(
              [
                { id: 'controls', label: 'Điều khiển', icon: Sliders },
                { id: 'solution', label: 'Lời giải', icon: BookOpen },
                { id: 'exercises', label: 'Luyện tập', icon: HelpCircle },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setDeckTab(id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  deckTab === id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {deckTab === 'controls' && (
              <div className="space-y-4">
                {/* Problem Statement */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Đề bài gốc
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                    {lab.problemStatement}
                  </p>
                </div>

                {/* Live Metrics */}
                {metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {metrics.map((m, idx) => (
                      <div
                        key={`${m.label}-${idx}`}
                        className={`rounded-xl border p-3 ${
                          m.tone === 'positive'
                            ? 'border-teal-200 bg-teal-50/50'
                            : m.tone === 'warning'
                              ? 'border-amber-200 bg-amber-50/50'
                              : m.tone === 'accent'
                                ? 'border-blue-200 bg-blue-50/50'
                                : 'border-slate-200 bg-white'
                        }`}
                      >
                        <p className="text-[11px] font-medium text-slate-500">{m.label}</p>
                        <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dynamic Parameter Sliders */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Tham số tương tác
                  </p>
                  {lab.parameters.length === 0 ? (
                    <p className="text-xs text-slate-500">Bài toán này không có tham số thay đổi.</p>
                  ) : (
                    lab.parameters.map((p) => {
                      const val = params[p.key] ?? p.defaultValue;
                      return (
                        <div key={p.key} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="flex items-center gap-1.5 font-medium text-slate-700">
                              {p.symbolLatex ? <MathFormula latex={p.symbolLatex} /> : null}
                              <span>{p.label}</span>
                            </span>
                            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {Number(val).toFixed(p.step < 0.1 ? 2 : 1)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={p.min}
                            max={p.max}
                            step={p.step}
                            value={val}
                            onChange={(e) => {
                              setIsPlaying(false);
                              setParams((prev) => ({
                                ...prev,
                                [p.key]: parseFloat(e.target.value),
                              }));
                            }}
                            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
                          />
                          <div className="flex justify-between font-mono text-[10px] text-slate-400">
                            <span>{p.min}</span>
                            <span>{p.max}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Intuition Tip */}
                {lab.intuition && (
                  <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-800">
                      Trực giác hình học
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">{lab.intuition}</p>
                  </div>
                )}
              </div>
            )}

            {deckTab === 'solution' && (
              <div className="space-y-4">
                {lab.mainFormulaLatex && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Công thức trọng tâm
                    </p>
                    <div className="text-slate-900">
                      <MathFormula latex={lab.mainFormulaLatex} display />
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  {(lab.steps ?? []).map((step, idx) => (
                    <div
                      key={`${step.title}-${idx}`}
                      className="rounded-xl border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-xs font-semibold text-slate-900">{step.title}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {step.explanation}
                          </p>
                          {step.latex && (
                            <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-slate-900">
                              <MathFormula latex={step.latex} display />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {deckTab === 'exercises' && (
              <div className="space-y-3">
                {(lab.similarExercises ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có bài tập tương tự kèm theo.</p>
                ) : (
                  lab.similarExercises.map((ex, idx) => {
                    const showHint = Boolean(expandedHints[idx]);
                    const showAns = Boolean(expandedAnswers[idx]);
                    return (
                      <div
                        key={`ex-${idx}`}
                        className="rounded-xl border border-slate-200 bg-white p-3.5"
                      >
                        <p className="text-[11px] font-semibold text-blue-700">
                          Bài luyện tập {idx + 1}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-800">{ex.prompt}</p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {showHint ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                            <span>{showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100"
                          >
                            {showAns ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                            <span>{showAns ? 'Ẩn đáp án' : 'Xem đáp án'}</span>
                          </button>
                        </div>

                        {showHint && (
                          <p className="mt-2.5 rounded-lg border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-xs leading-relaxed text-amber-900">
                            <strong>Gợi ý:</strong> {ex.hint}
                          </p>
                        )}
                        {showAns && (
                          <div className="mt-2.5 rounded-lg border border-teal-200/80 bg-teal-50/50 px-3 py-2 text-slate-900">
                            <p className="mb-1 text-[11px] font-semibold text-teal-800">
                              Đáp án
                            </p>
                            <MathFormula latex={ex.answerLatex} display />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Share / QR Modal */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Chia sẻ Lab 3D qua Link và Mã QR"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShareOpen(false);
              setZoomQr(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Chia sẻ Lab 3D cho cả lớp
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sinh viên quét mã QR hoặc mở liên kết để tự xoay mô hình này trên điện thoại.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShareOpen(false);
                  setZoomQr(false);
                }}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {shareLoading ? (
              <div className="mt-4 animate-pulse space-y-4" role="status" aria-label="Đang tạo liên kết ngắn và mã QR">
                <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="h-44 w-44 rounded-xl bg-slate-200/80" />
                  <div className="h-3 w-36 rounded bg-slate-200/70" />
                </div>
                <div className="h-10 w-full rounded-xl bg-slate-200/70" />
                <p className="text-center text-[11px] text-slate-500">Đang tạo liên kết ngắn &amp; mã QR…</p>
              </div>
            ) : shareError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{shareError}</span>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <button
                    type="button"
                    onClick={() => setZoomQr(true)}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xs"
                    title="Phóng to mã QR cho máy chiếu"
                  >
                    <QrCodeImage
                      value={shareUrl}
                      alt={`Mã QR chia sẻ ${lab.title}`}
                      className="h-48 w-48"
                    />
                    <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-medium text-white opacity-90 group-hover:opacity-100">
                      <Maximize2 className="h-2.5 w-2.5" />
                      Phóng to
                    </span>
                  </button>
                  <p className="text-[11px] text-slate-500">
                    Lưu trực tuyến trên máy chủ tạm thời 24 giờ
                  </p>
                </div>

                {privateHost && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      Đang dùng địa chỉ nội bộ/dev. Khi phát cho lớp, hãy mở bằng đường link công khai (shared/published URL) để điện thoại sinh viên quét truy cập được.
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-teal-400" />
                        <span>Đã copy</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Projector Zoom QR Overlay */}
      {zoomQr && shareUrl && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white p-6"
          onClick={() => setZoomQr(false)}
        >
          <p className="mb-3 font-display text-lg font-semibold text-slate-900">{lab.title}</p>
          <QrCodeImage
            value={shareUrl}
            alt={`Mã QR phóng to ${lab.title}`}
            className="h-[min(70vw,420px)] w-[min(70vw,420px)] rounded-2xl border border-slate-200 p-3 shadow-lg"
          />
          <p className="mt-4 text-xs text-slate-500">Chạm bất kỳ đâu để đóng</p>
        </div>
      )}
    </div>
  );
}
