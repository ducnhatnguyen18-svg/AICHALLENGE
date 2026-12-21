import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Grid,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { ModuleDef, ParamValues } from '../types/math';
import type { CameraPose } from '../types/instructor';
import type { CameraPreset } from '../types/sceneActions';
import { buildModuleScene } from '../three/buildModuleScene';
import { disposeObject3D } from '../three/helpers';

export interface MathViewport3DHandle {
  getCameraPose: () => CameraPose | null;
}

interface MathViewport3DProps {
  module: ModuleDef;
  params: ParamValues;
  customFormula?: string;
  isPlaying: boolean;
  presenterMode?: boolean;
  cameraSignal?: { id: number; preset: CameraPreset } | null;
  cameraPoseSignal?: { id: number; pose: CameraPose } | null;
  onTogglePlay: () => void;
  onResetParams: () => void;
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

export const MathViewport3D = forwardRef<MathViewport3DHandle, MathViewport3DProps>(
  function MathViewport3D(
    {
      module,
      params,
      customFormula,
      isPlaying,
      presenterMode = false,
      cameraSignal,
      cameraPoseSignal,
      onTogglePlay,
      onResetParams,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [showGrid, setShowGrid] = useState(true);
    const [dockOpen, setDockOpen] = useState(true);
    const [activeCam, setActiveCam] = useState<CameraPreset>('default');
    const [contextLost, setContextLost] = useState(false);
    const [hoverInfo, setHoverInfo] = useState<{ label: string; x: number; y: number } | null>(null);
    const lastCameraSignalRef = useRef<number>(0);
    const lastCameraPoseSignalRef = useRef<number>(0);

  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    contentGroup: THREE.Group;
    requestRender: () => void;
    transitionTo: (pos: [number, number, number], target: [number, number, number]) => void;
  } | null>(null);

  const lastModuleRef = useRef<string>(module.id);

  useImperativeHandle(
    ref,
    () => ({
      getCameraPose: () => {
        const engine = engineRef.current;
        if (!engine) return null;
        const p = engine.camera.position;
        const t = engine.controls.target;
        return {
          pos: [p.x, p.y, p.z],
          target: [t.x, t.y, t.z],
        };
      },
    }),
    [],
  );

  // Initialize Three.js WebGL renderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF2F6');
    scene.fog = new THREE.Fog('#ECF1F7', 16, 36);

    // Subtle studio gradient backdrop dome for calibrated architectural depth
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

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    if (cameraPoseSignal) {
      lastCameraPoseSignalRef.current = cameraPoseSignal.id;
      camera.position.set(...cameraPoseSignal.pose.pos);
    } else {
      camera.position.set(...module.defaultCamera.pos);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    // Studio environment map for calibrated metallic/ceramic highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-point warm/cool academic studio lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.38);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.58);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    if (cameraPoseSignal) {
      controls.target.set(...cameraPoseSignal.pose.target);
    } else {
      controls.target.set(...module.defaultCamera.target);
    }
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 16;
    controls.update();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitionTarget: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let lastTime = performance.now();
    let disposed = false;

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

        const changed = controls.update();
        if (changed && !isSoftwareGl) needsMore = true;

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMore)) {
            requestRender();
          }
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

    // Lightweight hover raycaster for inspecting 3D vectors
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lastHoverLabel: string | null = null;
    let isDragging = false;
    let hoverRaf = 0;

    const onPointerDown = () => {
      isDragging = true;
      setHoverInfo(null);
      lastHoverLabel = null;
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
          const label = hit.object.userData?.hoverLabel as string | undefined;
          if (label) {
            found = label;
            break;
          }
        }
        if (found) {
          renderer.domElement.style.cursor = 'pointer';
          setHoverInfo({ label: found, x: localX, y: localY });
          lastHoverLabel = found;
        } else if (lastHoverLabel !== null) {
          renderer.domElement.style.cursor = 'grab';
          setHoverInfo(null);
          lastHoverLabel = null;
        }
      });
    };
    const onPointerLeave = () => {
      setHoverInfo(null);
      lastHoverLabel = null;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      transitionTarget = null;
    });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 100);
      const h = Math.max(container.clientHeight, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    // Populate initial scene
    const initialGroup = buildModuleScene(module.id, params, showGrid, customFormula);
    contentGroup.add(initialGroup);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    engineRef.current = {
      scene,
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
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObject3D(contentGroup);
      skyGeo.dispose();
      skyMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild geometry cleanly whenever module, parameters, or grid toggle change
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    while (engine.contentGroup.children.length > 0) {
      const child = engine.contentGroup.children[0];
      engine.contentGroup.remove(child);
      disposeObject3D(child);
    }

    const built = buildModuleScene(module.id, params, showGrid, customFormula);
    engine.contentGroup.add(built);

    if (lastModuleRef.current !== module.id) {
      lastModuleRef.current = module.id;
      setHoverInfo(null);
      if (cameraPoseSignal && cameraPoseSignal.id !== lastCameraPoseSignalRef.current) {
        lastCameraPoseSignalRef.current = cameraPoseSignal.id;
        setActiveCam('default');
        engine.transitionTo(cameraPoseSignal.pose.pos, cameraPoseSignal.pose.target);
      } else if (cameraSignal && cameraSignal.id !== lastCameraSignalRef.current) {
        lastCameraSignalRef.current = cameraSignal.id;
        setActiveCam(cameraSignal.preset);
        if (cameraSignal.preset === 'top') {
          engine.transitionTo([0.01, 7.6, 0.4], [0, 0, 0]);
        } else if (cameraSignal.preset === 'front') {
          engine.transitionTo([0, 1.4, 7.2], [0, 0.4, 0]);
        } else {
          engine.transitionTo(module.defaultCamera.pos, module.defaultCamera.target);
        }
      } else {
        setActiveCam('default');
        engine.transitionTo(module.defaultCamera.pos, module.defaultCamera.target);
      }
    } else {
      engine.requestRender();
    }
  }, [
    module.id,
    module.defaultCamera.pos,
    module.defaultCamera.target,
    params,
    showGrid,
    customFormula,
    cameraSignal,
    cameraPoseSignal,
  ]);

  const handleCameraPreset = (preset: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    setActiveCam(preset);
    if (preset === 'default') {
      engine.transitionTo(module.defaultCamera.pos, module.defaultCamera.target);
    } else if (preset === 'top') {
      engine.transitionTo([0.01, 7.6, 0.4], [0, 0, 0]);
    } else {
      engine.transitionTo([0, 1.4, 7.2], [0, 0.4, 0]);
    }
  };

  useEffect(() => {
    if (!cameraSignal || cameraSignal.id === lastCameraSignalRef.current) return;
    lastCameraSignalRef.current = cameraSignal.id;
    handleCameraPreset(cameraSignal.preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraSignal]);

  useEffect(() => {
    if (!cameraPoseSignal || cameraPoseSignal.id === lastCameraPoseSignalRef.current) return;
    lastCameraPoseSignalRef.current = cameraPoseSignal.id;
    engineRef.current?.transitionTo(cameraPoseSignal.pose.pos, cameraPoseSignal.pose.target);
  }, [cameraPoseSignal]);

  const camPresets: { id: CameraPreset; label: string }[] = [
    { id: 'default', label: 'Phối cảnh' },
    { id: 'top', label: 'Trên xuống' },
    { id: 'front', label: 'Chính diện' },
  ];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#EEF2F6] select-none">
      {/* Dedicated empty WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Subtle hover inspector tooltip for 3D vectors */}
      <AnimatePresence>
        {hoverInfo && (
          <motion.div
            key="hover-tip"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.14 }}
            className="pointer-events-none absolute z-30 rounded-md border border-slate-300 bg-white/95 px-2.5 py-1 font-mono text-xs font-semibold text-slate-900 shadow-sm"
            style={{
              left: Math.max(12, hoverInfo.x + 14),
              top: Math.max(12, hoverInfo.y - 34),
            }}
          >
            {hoverInfo.label}
          </motion.div>
        )}
      </AnimatePresence>

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#EEF2F6] p-6 text-center">
          <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Không gian 3D đang tạm dừng
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Trình duyệt vừa giải phóng ngữ cảnh đồ họa WebGL. Vui lòng tải lại trang để tiếp tục mô phỏng.
            </p>
          </div>
        </div>
      )}

      {/* Minimal top-left module legend (solid translucent surface, no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1.5">
        <div
          className={`pointer-events-auto rounded-lg border border-slate-200/90 bg-white/95 shadow-sm ${
            presenterMode ? 'px-4 py-2.5' : 'px-3 py-2'
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 ${
              presenterMode ? 'text-sm font-medium' : 'text-xs'
            }`}
          >
            {module.legend.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className={`inline-block rounded-sm shrink-0 ${
                    presenterMode ? 'h-3 w-3' : 'h-2.5 w-2.5'
                  }`}
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Subtle interaction hint (hidden in presenter mode to keep projector screen clean) */}
      {!presenterMode && (
        <div className="pointer-events-none absolute top-4 right-4 z-10 hidden sm:block rounded-md border border-slate-200/80 bg-white/92 px-2.5 py-1 text-[11px] text-slate-600">
          Kéo để xoay · Cuộn để thu phóng · Rê vào vectơ để xem nhãn
        </div>
      )}

      {/* Collapsible bottom control dock */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex w-[min(640px,94%)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 active:scale-[0.97] whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          <span>{dockOpen ? 'Ẩn thanh góc nhìn' : 'Hiện thanh góc nhìn'}</span>
        </button>

        <AnimatePresence initial={false}>
          {dockOpen && (
            <motion.div
              key="viewport-dock"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-md shadow-slate-900/5"
            >
              {module.hasAnimation && (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-slate-800 active:scale-[0.96] whitespace-nowrap shrink-0"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Tạm dừng' : module.animationLabel || 'Phát'}</span>
                </button>
              )}

              <div className="relative flex items-center rounded-lg bg-slate-100 p-0.5">
                {camPresets.map((preset) => {
                  const active = activeCam === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleCameraPreset(preset.id)}
                      className={`relative z-10 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="cam-preset-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-md bg-white shadow-xs"
                        />
                      )}
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                title="Bật hoặc tắt lưới tọa độ"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all active:scale-[0.96] whitespace-nowrap shrink-0 ${
                  showGrid
                    ? 'border-slate-300 bg-slate-100 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
                <span>Lưới</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetParams();
                  handleCameraPreset('default');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.96] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Đặt lại</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
});
