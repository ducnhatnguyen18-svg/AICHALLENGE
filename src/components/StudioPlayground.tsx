import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Grid,
  Lightbulb,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useAppPreferences } from '../contexts/AppContext';
import {
  ELEMENT_TYPE_LABELS,
  STUDIO_PALETTE_COLORS,
  createDefaultStudioSpec,
  createElementTemplate,
  createGalleryCreation,
  summarizeFormulaForTitle,
  type GalleryCreation,
  type StudioSuggestion,
} from '../lib/studioGallery';
import {
  buildCustomLabDefaultCamera,
  buildCustomLabScene,
} from '../three/buildCustomLabScene';
import { disposeObject3D } from '../three/helpers';
import type { CustomLabElement, CustomLabParam, CustomLabSpec } from '../types/customLab';
import type { ParamValues } from '../types/math';
import { ErrorBoundary } from './ErrorBoundary';

interface StudioPlaygroundProps {
  remixSource?: GalleryCreation | null;
  onBackToGallery: () => void;
  onSaved: (creation: GalleryCreation) => void;
  onRequestLogin: () => void;
}

const ADDABLE_TYPES: CustomLabElement['type'][] = [
  'surface3d',
  'parametricCurve3d',
  'curve2d',
  'revolution3d',
  'plane3d',
  'vector3d',
  'point3d',
];

function cloneSpec(spec: CustomLabSpec): CustomLabSpec {
  return JSON.parse(JSON.stringify(spec)) as CustomLabSpec;
}

function getInitParams(spec: CustomLabSpec): ParamValues {
  const map: ParamValues = {};
  for (const p of spec.parameters) {
    map[p.key] = p.defaultValue;
  }
  return map;
}

export function StudioPlayground({
  remixSource = null,
  onBackToGallery,
  onSaved,
  onRequestLogin,
}: StudioPlaygroundProps) {
  const { user, profileDisplayName, effectiveTheme, settings } = useAppPreferences();

  const [spec, setSpec] = useState<CustomLabSpec>(() =>
    remixSource ? cloneSpec(remixSource.labSpec) : createDefaultStudioSpec(),
  );
  const [params, setParams] = useState<ParamValues>(() =>
    getInitParams(remixSource ? remixSource.labSpec : createDefaultStudioSpec()),
  );
  const [showGrid, setShowGrid] = useState<boolean>(settings.showGridByDefault);
  const [newElementType, setNewElementType] = useState<CustomLabElement['type']>('parametricCurve3d');
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // AI Variation Suggestions state
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<StudioSuggestion[]>([]);
  const [suggestNotice, setSuggestNotice] = useState<string | null>(null);

  // Save to Gallery state
  const [saveOpen, setSaveOpen] = useState(false);
  const [titleLoading, setTitleLoading] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<{
    scene: THREE.Scene;
    skyMat: THREE.ShaderMaterial;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    contentGroup: THREE.Group;
    requestRender: () => void;
    transitionTo: (pos: [number, number, number], target: [number, number, number]) => void;
  } | null>(null);

  // Reset when remix source changes
  useEffect(() => {
    const next = remixSource ? cloneSpec(remixSource.labSpec) : createDefaultStudioSpec();
    setSpec(next);
    setParams(getInitParams(next));
    setSuggestions([]);
    setSuggestNotice(null);
    setSaveOpen(false);
    setSaveError(null);
  }, [remixSource]);

  // Mount Three.js renderer (exact same setup pattern as CustomLabWorkspace without modifying it)
  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF2F6');
    scene.fog = new THREE.Fog('#ECF1F7', 16, 36);

    const skyGeo = new THREE.SphereGeometry(28, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#E2EAF4') },
        uMid: { value: new THREE.Color('#F2F5F9') },
        uBottom: { value: new THREE.Color('#E6ECF3') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(uMid, uTop, smoothstep(0.0, 0.72, h))
            : mix(uMid, uBottom, smoothstep(0.0, 0.55, -h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    const initCam = buildCustomLabDefaultCamera(spec);
    camera.position.set(...initCam.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environment = envTex;
      disposeObject3D(roomEnv);
      pmrem.dispose();
    } catch {
      envTex = null;
    }

    scene.add(new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.05));
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(6, 9, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.6);
    fillLight.position.set(-6, 4, -4);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.2;
    controls.maxDistance = 18;
    controls.target.set(...initCam.target);
    controls.update();

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    let disposed = false;
    let rafId = 0;
    let transitionActive = false;
    const goalPos = new THREE.Vector3();
    const goalTarget = new THREE.Vector3();

    const requestRender = () => {
      if (disposed || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (disposed) return;
        let keepRunning = controls.update();
        if (transitionActive) {
          camera.position.lerp(goalPos, 0.14);
          controls.target.lerp(goalTarget, 0.14);
          controls.update();
          if (
            camera.position.distanceTo(goalPos) < 0.03 &&
            controls.target.distanceTo(goalTarget) < 0.03
          ) {
            camera.position.copy(goalPos);
            controls.target.copy(goalTarget);
            transitionActive = false;
          } else {
            keepRunning = true;
          }
        }
        renderer.render(scene, camera);
        if (keepRunning) requestRender();
      });
    };

    const transitionTo = (pos: [number, number, number], target: [number, number, number]) => {
      goalPos.set(...pos);
      goalTarget.set(...target);
      transitionActive = true;
      requestRender();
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
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 160);
      const h = Math.max(container.clientHeight, 160);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    engineRef.current = { scene, skyMat, camera, controls, contentGroup, requestRender, transitionTo };
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObject3D(contentGroup);
      envTex?.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync studio backdrop with Light / Dark theme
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

  // Rebuild 3D content whenever spec, params, or grid toggle change
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      disposeObject3D(engine.contentGroup);
      const built = buildCustomLabScene(spec, params, showGrid);
      engine.contentGroup.add(built);
      setSceneError(null);
      engine.requestRender();
    } catch {
      setSceneError('Biểu thức chưa hợp lệ. Vui lòng kiểm tra ký hiệu toán học (dùng * cho nhân, ^ cho lũy thừa).');
    }
  }, [spec, params, showGrid]);

  const handleResetCamera = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const cam = buildCustomLabDefaultCamera(spec);
    engine.transitionTo(cam.pos, cam.target);
  };

  const handleAddElement = () => {
    const el = createElementTemplate(newElementType);
    setSpec((prev) => ({
      ...prev,
      scene: {
        ...prev.scene,
        elements: [...prev.scene.elements, el],
      },
    }));
  };

  const handleRemoveElement = (idx: number) => {
    setSpec((prev) => {
      if (prev.scene.elements.length <= 1) return prev;
      return {
        ...prev,
        scene: {
          ...prev.scene,
          elements: prev.scene.elements.filter((_, i) => i !== idx),
        },
      };
    });
  };

  const handleUpdateElement = (idx: number, patch: Record<string, unknown>) => {
    setSpec((prev) => ({
      ...prev,
      scene: {
        ...prev.scene,
        elements: prev.scene.elements.map((el, i) =>
          i === idx ? ({ ...el, ...patch } as CustomLabElement) : el,
        ),
      },
    }));
  };

  const handleAddParam = () => {
    const candidateKeys = ['a', 'b', 'c', 'd', 'k', 'm', 'n', 'w'];
    const used = new Set(spec.parameters.map((p) => p.key));
    const nextKey = candidateKeys.find((k) => !used.has(k));
    if (!nextKey) return;
    const nextParam: CustomLabParam = {
      key: nextKey,
      label: `Tham số ${nextKey}`,
      symbolLatex: nextKey,
      min: -3,
      max: 3,
      step: 0.1,
      defaultValue: 1,
    };
    setSpec((prev) => ({ ...prev, parameters: [...prev.parameters, nextParam] }));
    setParams((prev) => ({ ...prev, [nextKey]: 1 }));
  };

  const handleRemoveParam = (key: string) => {
    setSpec((prev) => ({
      ...prev,
      parameters: prev.parameters.filter((p) => p.key !== key),
    }));
    setParams((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSuggestVariations = async () => {
    setSuggestLoading(true);
    setSuggestNotice(null);
    setSuggestions([]);
    try {
      const res = await fetch('/api/studio/suggest-variation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentElements: spec.scene.elements,
          currentParams: spec.parameters,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { suggestions?: StudioSuggestion[] };
      const list = Array.isArray(data.suggestions) ? data.suggestions : [];
      if (list.length === 0) {
        setSuggestNotice('Chưa có gợi ý mới lúc này. Bạn có thể tự điều chỉnh thanh trượt hoặc thêm phần tử khác.');
      } else {
        setSuggestions(list);
      }
    } catch {
      setSuggestNotice('Chưa thể kết nối để gợi ý biến tấu. Bạn vẫn có thể sáng tạo bình thường.');
    } finally {
      setSuggestLoading(false);
    }
  };

  const handleApplySuggestion = (s: StudioSuggestion) => {
    setParams((prev) => ({ ...prev, [s.paramKey]: s.suggestedValue }));
    setSuggestions((prev) => prev.filter((item) => item !== s));
  };

  const handleOpenSaveDialog = async () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    setSaveOpen(true);
    setSaveError(null);
    setTitleLoading(true);
    setTitleDraft('');
    try {
      const formula = summarizeFormulaForTitle(spec);
      const elementTypes = Array.from(new Set(spec.scene.elements.map((e) => e.type)));
      const res = await fetch('/api/studio/generate-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainFormulaLatex: formula, elementTypes }),
      });
      const data = (await res.json().catch(() => ({}))) as { title?: string };
      setTitleDraft((data.title || 'Tác phẩm không tên').slice(0, 100));
    } catch {
      setTitleDraft('Tác phẩm không tên');
    } finally {
      setTitleLoading(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    const cleanTitle = titleDraft.trim();
    if (!cleanTitle) {
      setSaveError('Vui lòng nhập tên cho tác phẩm trước khi lưu.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const specToSave: CustomLabSpec = {
        ...cloneSpec(spec),
        title: cleanTitle,
        mainFormulaLatex: summarizeFormulaForTitle(spec) || spec.mainFormulaLatex,
        parameters: spec.parameters.map((p) => ({
          ...p,
          defaultValue: params[p.key] ?? p.defaultValue,
        })),
      };
      const created = await createGalleryCreation({
        authorUid: user.uid,
        authorName: profileDisplayName || user.displayName || 'Thành viên MathHelp',
        title: cleanTitle,
        labSpec: specToSave,
        remixOfId: remixSource?.id ?? null,
      });
      setSaveOpen(false);
      setSavedToast(`Đã lưu "${created.title}" vào phòng trưng bày.`);
      window.setTimeout(() => setSavedToast(null), 3200);
      onSaved(created);
    } catch {
      setSaveError('Không thể lưu tác phẩm lúc này. Vui lòng kiểm tra đăng nhập hoặc quyền Firestore rồi thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const elementCountLabel = useMemo(
    () => `${spec.scene.elements.length} phần tử`,
    [spec.scene.elements.length],
  );

  return (
    <div className="flex min-h-[calc(100vh-61px)] flex-col bg-[#F8FAFC] lg:h-[calc(100vh-61px)] lg:overflow-hidden">
      {/* Compact Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToGallery}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Phòng trưng bày</span>
          </button>

          <h1 className="truncate font-display text-sm font-semibold text-slate-900 sm:text-[15px]">
            Bàn sáng tạo 3D
          </h1>

          <span className="hidden text-xs text-slate-400 sm:inline">·</span>
          <span className="hidden text-xs text-slate-500 sm:inline tabular-nums">{elementCountLabel}</span>

          {remixSource && (
            <span className="hidden truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 md:inline">
              Remix từ: {remixSource.title}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={suggestLoading}
            onClick={() => void handleSuggestVariations()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            {suggestLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700" />
            ) : (
              <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
            )}
            <span>Gợi ý biến tấu</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => void handleOpenSaveDialog()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Lưu vào phòng trưng bày</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestLogin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <span>Đăng nhập để lưu</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[360px_1fr]">
        {/* Left Inspector: Elements & Parameters */}
        <aside className="studio-scroll flex max-h-[46vh] flex-col gap-5 overflow-y-auto border-b border-slate-200 bg-white p-4 lg:max-h-none lg:border-r lg:border-b-0">
          {/* Parameters */}
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tham số điều chỉnh
              </h2>
              <button
                type="button"
                disabled={spec.parameters.length >= 6}
                onClick={handleAddParam}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 transition-colors hover:text-blue-900 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
                <span>Thêm biến</span>
              </button>
            </div>

            {spec.parameters.length === 0 ? (
              <p className="mt-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                Chưa có tham số nào. Bấm &ldquo;Thêm biến&rdquo; để tạo thanh trượt điều khiển trực tiếp.
              </p>
            ) : (
              <div className="mt-2.5 space-y-3">
                {spec.parameters.map((param) => {
                  const val = params[param.key] ?? param.defaultValue;
                  const pct =
                    param.max > param.min
                      ? ((val - param.min) / (param.max - param.min)) * 100
                      : 50;
                  return (
                    <div key={param.key} className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800">{param.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold tabular-nums text-blue-700">
                            {val.toFixed(1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveParam(param.key)}
                            aria-label={`Xóa biến ${param.key}`}
                            className="text-slate-400 transition-colors hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        value={val}
                        style={{ '--slider-pct': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties}
                        onChange={(e) =>
                          setParams((prev) => ({
                            ...prev,
                            [param.key]: Number(e.target.value),
                          }))
                        }
                        className="math-slider mt-2"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Elements List */}
          <section className="border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-500">
                Phần tử hình học
              </h2>
              <div className="flex items-center gap-1.5">
                <select
                  value={newElementType}
                  onChange={(e) => setNewElementType(e.target.value as CustomLabElement['type'])}
                  aria-label="Loại phần tử mới"
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  {ADDABLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ELEMENT_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddElement}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                >
                  <Plus className="h-3 w-3" />
                  <span>Thêm</span>
                </button>
              </div>
            </div>

            <div className="mt-3 space-y-2.5">
              {spec.scene.elements.map((el, idx) => (
                <div
                  key={`${el.type}-${idx}`}
                  className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {ELEMENT_TYPE_LABELS[el.type]}
                    </span>
                    <button
                      type="button"
                      disabled={spec.scene.elements.length <= 1}
                      onClick={() => handleRemoveElement(idx)}
                      aria-label="Xóa phần tử"
                      className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {el.type === 'parametricCurve3d' ? (
                    <div className="space-y-1.5">
                      {(['xExpr', 'yExpr', 'zExpr'] as const).map((field) => (
                        <label key={field} className="flex items-center gap-2 text-[11px]">
                          <span className="w-6 shrink-0 font-mono font-semibold text-slate-500">
                            {field[0]}(t)
                          </span>
                          <input
                            type="text"
                            value={el[field]}
                            onChange={(e) => handleUpdateElement(idx, { [field]: e.target.value })}
                            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  ) : 'expr' in el ? (
                    <label className="block space-y-1 text-[11px]">
                      <span className="text-slate-500">Biểu thức</span>
                      <input
                        type="text"
                        value={el.expr}
                        onChange={(e) => handleUpdateElement(idx, { expr: e.target.value })}
                        className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </label>
                  ) : el.type === 'plane3d' ? (
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['aExpr', 'bExpr', 'cExpr', 'dExpr'] as const).map((field) => (
                        <label key={field} className="block text-[10px]">
                          <span className="font-mono text-slate-500">{field[0]}</span>
                          <input
                            type="text"
                            value={el[field]}
                            onChange={(e) => handleUpdateElement(idx, { [field]: e.target.value })}
                            className="mt-0.5 w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  ) : el.type === 'vector3d' ? (
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((axis) => (
                        <label key={axis} className="block text-[10px]">
                          <span className="font-mono text-slate-500">{['vx', 'vy', 'vz'][axis]}</span>
                          <input
                            type="text"
                            value={el.end[axis]}
                            onChange={(e) => {
                              const nextEnd: [string, string, string] = [...el.end] as [string, string, string];
                              nextEnd[axis] = e.target.value;
                              handleUpdateElement(idx, { end: nextEnd });
                            }}
                            className="mt-0.5 w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  ) : el.type === 'point3d' ? (
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((axis) => (
                        <label key={axis} className="block text-[10px]">
                          <span className="font-mono text-slate-500">{['x', 'y', 'z'][axis]}</span>
                          <input
                            type="text"
                            value={el.coords[axis]}
                            onChange={(e) => {
                              const nextCoords: [string, string, string] = [...el.coords] as [string, string, string];
                              nextCoords[axis] = e.target.value;
                              handleUpdateElement(idx, { coords: nextCoords });
                            }}
                            className="mt-0.5 w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  ) : null}

                  {/* Color & Opacity */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      {STUDIO_PALETTE_COLORS.map((swatch) => {
                        const active = ('color' in el ? el.color : '#1D4ED8') === swatch.hex;
                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            title={swatch.label}
                            onClick={() => handleUpdateElement(idx, { color: swatch.hex })}
                            className={`h-4 w-4 rounded-full border transition-transform ${
                              active ? 'scale-110 border-slate-900 ring-1 ring-slate-900' : 'border-white shadow-xs'
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        );
                      })}
                    </div>

                    {'opacity' in el && (
                      <label className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span>Độ đục</span>
                        <input
                          type="range"
                          min={0.15}
                          max={1}
                          step={0.05}
                          value={el.opacity ?? 0.85}
                          onChange={(e) =>
                            handleUpdateElement(idx, { opacity: Number(e.target.value) })
                          }
                          className="w-16 accent-blue-700"
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {!user && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              Bạn có thể tự do thử nghiệm không gian 3D mà không cần tài khoản.{' '}
              <button
                type="button"
                onClick={onRequestLogin}
                className="font-semibold text-blue-700 underline-offset-2 hover:underline"
              >
                Đăng nhập
              </button>{' '}
              khi muốn lưu tác phẩm lên phòng trưng bày.
            </div>
          )}
        </aside>

        {/* Right 3D Canvas Stage */}
        <div className="relative min-h-[380px] flex-1 bg-[#EEF2F6] lg:min-h-0">
          <ErrorBoundary
            compact
            title="Không thể dựng không gian 3D"
            description="Đã xảy ra lỗi hiển thị cục bộ. Vui lòng thử lại để tiếp tục sáng tạo."
          >
            <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />
          </ErrorBoundary>

          {contextLost && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/90 p-6 text-center">
              <div className="max-w-xs space-y-2">
                <AlertTriangle className="mx-auto h-6 w-6 text-amber-600" />
                <p className="text-xs font-medium text-slate-800">
                  Kết nối đồ họa 3D tạm gián đoạn. Vui lòng tải lại hoặc thử lại sau giây lát.
                </p>
              </div>
            </div>
          )}

          {/* Top-right viewport controls */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              title="Bật/tắt lưới tọa độ"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-xs transition-colors ${
                showGrid
                  ? 'border-slate-300 bg-white text-slate-900'
                  : 'border-slate-200 bg-white/80 text-slate-500 hover:text-slate-900'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lưới</span>
            </button>
            <button
              type="button"
              onClick={handleResetCamera}
              title="Đặt lại góc nhìn"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-xs transition-colors hover:bg-white hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đặt lại góc</span>
            </button>
          </div>

          {sceneError && (
            <div className="absolute bottom-3 left-3 z-10 max-w-md rounded-lg border border-rose-200 bg-rose-50/95 px-3 py-2 text-xs text-rose-800 shadow-sm">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>{sceneError}</span>
              </div>
            </div>
          )}

          {/* Non-blocking AI Variation Suggestion Cards */}
          {(suggestions.length > 0 || suggestNotice) && (
            <div className="absolute right-3 bottom-3 z-10 w-[min(320px,calc(100%-1.5rem))] space-y-2">
              {suggestNotice && (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white/95 p-3 text-xs text-slate-700 shadow-md">
                  <span>{suggestNotice}</span>
                  <button
                    type="button"
                    onClick={() => setSuggestNotice(null)}
                    aria-label="Đóng thông báo"
                    className="text-slate-400 hover:text-slate-800"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {suggestions.map((s, idx) => (
                <div
                  key={`${s.paramKey}-${idx}`}
                  className="rounded-xl border border-blue-200 bg-white/95 p-3 text-xs shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      Thử chỉnh <span className="font-mono text-blue-700">{s.paramKey} = {s.suggestedValue}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setSuggestions((prev) => prev.filter((item) => item !== s))}
                      aria-label="Bỏ qua gợi ý"
                      className="text-slate-400 hover:text-slate-800"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-600">{s.reason}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApplySuggestion(s)}
                      className="rounded-md bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-slate-800"
                    >
                      Áp dụng
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuggestions((prev) => prev.filter((item) => item !== s))}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Bỏ qua
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {savedToast && (
            <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 shadow-sm">
              <Check className="h-3.5 w-3.5 text-teal-600" />
              <span>{savedToast}</span>
            </div>
          )}

          {/* Save to Gallery Title Dialog */}
          {saveOpen && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/35 p-4">
              <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      Lưu vào phòng trưng bày
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Tên tác phẩm được gợi ý tự động; bạn có thể chỉnh lại trước khi đăng.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSaveOpen(false)}
                    aria-label="Đóng"
                    className="text-slate-400 hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  <label className="block text-xs font-medium text-slate-700">Tên tác phẩm</label>
                  {titleLoading ? (
                    <div className="h-9 w-full animate-pulse rounded-lg bg-slate-100" />
                  ) : (
                    <input
                      type="text"
                      maxLength={100}
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      placeholder="Ví dụ: Sóng Lượng Giác Giao Thoa"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  )}
                  {remixSource && (
                    <p className="text-[11px] text-slate-500">
                      Sẽ ghi chú: Remix từ &ldquo;{remixSource.title}&rdquo;
                    </p>
                  )}
                  {saveError && (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-800">
                      {saveError}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSaveOpen(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={saving || titleLoading}
                    onClick={() => void handleConfirmSave()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Đăng lên Gallery</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
