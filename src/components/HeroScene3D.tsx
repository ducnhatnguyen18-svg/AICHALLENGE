import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeObject3D, heightColor, m2w, makeVectorArrow } from '../three/helpers';

type HeroShape = 'wave' | 'saddle' | 'paraboloid';

const HERO_MODES: { id: HeroShape; label: string; formula: string }[] = [
  { id: 'wave', label: 'Sóng tròn', formula: 'z = sin(r)·e^(−0.1r²)' },
  { id: 'saddle', label: 'Yên ngựa', formula: 'z = 0.28(x² − y²)' },
  { id: 'paraboloid', label: 'Paraboloid', formula: 'z = 0.22(x² + y²) − 0.7' },
];

const evalHeroHeight = (shape: HeroShape, x: number, y: number, phase: number): number => {
  if (shape === 'wave') {
    const r = Math.sqrt(x * x + y * y);
    return 1.15 * Math.sin(1.45 * r - phase) * Math.exp(-0.085 * r * r);
  }
  if (shape === 'saddle') {
    const breathe = 1 + 0.14 * Math.sin(phase * 0.85);
    return 0.28 * (x * x - y * y) * breathe;
  }
  const ripple = 0.12 * Math.sin(phase * 0.9 + (x * x + y * y) * 0.35);
  return 0.22 * (x * x + y * y) - 0.72 + ripple;
};

const isSoftwareRenderer = (renderer: THREE.WebGLRenderer): boolean => {
  try {
    const gl = renderer.getContext();
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

export default function HeroScene3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<HeroShape>('wave');
  const applyModeRef = useRef<(() => void) | null>(null);
  const [mode, setMode] = useState<HeroShape>('wave');
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
    applyModeRef.current?.();
  }, [mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSmallScreen = window.innerWidth < 768;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const range = 2.2;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSmallScreen,
        alpha: true,
      });
    } catch {
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          alpha: true,
        });
      } catch {
        setFallback(true);
        return;
      }
    }

    const isSoftwareGl = isSoftwareRenderer(renderer);
    const segments = isSoftwareGl || isSmallScreen ? 32 : 48;

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 220);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Subtle studio gradient environment map for ceramic sheen (optional if driver fails)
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

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(6.9, 4.9, 6.9);

    // 3-point academic studio lighting
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.0));
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.7);
    rimLight.position.set(-5, 3, -5);
    scene.add(rimLight);

    const pivot = new THREE.Group();
    scene.add(pivot);

    // Subtle radial-faded floor drafting grid
    const gridGeo = new THREE.PlaneGeometry(7.8, 7.8, 1, 1);
    const gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color('#94A3B8') },
        uMajor: { value: new THREE.Color('#64748B') },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uMajor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 10.0;
          vec2 fw = max(fwidth(p), vec2(0.001));
          vec2 grid = abs(fract(p - 0.5) - 0.5) / fw;
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float dist = length(vUv - 0.5) * 2.0;
          float fade = smoothstep(1.0, 0.18, dist);
          float alpha = line * fade * 0.42;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(mix(uColor, uMajor, smoothstep(0.65, 0.0, dist)), alpha);
        }
      `,
    });
    const floorGrid = new THREE.Mesh(gridGeo, gridMat);
    floorGrid.rotation.x = -Math.PI / 2;
    floorGrid.position.y = -1.45;
    pivot.add(floorGrid);

    // Build dynamic morphing surface geometry
    const verts = (segments + 1) * (segments + 1);
    const positions = new Float32Array(verts * 3);
    const colors = new Float32Array(verts * 3);
    const currentZ = new Float32Array(verts);
    const indices: number[] = [];
    const stride = segments + 1;

    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < segments; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    surfGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    surfGeo.setIndex(indices);

    const updateSurface = (phase: number, blend: number) => {
      const targetShape = modeRef.current;
      let minZ = Infinity;
      let maxZ = -Infinity;

      let ptr = 0;
      for (let i = 0; i <= segments; i++) {
        const x = -range + (i / segments) * (2 * range);
        for (let j = 0; j <= segments; j++) {
          const y = -range + (j / segments) * (2 * range);
          const tz = evalHeroHeight(targetShape, x, y, phase);
          const z = blend >= 1 ? tz : currentZ[ptr] + (tz - currentZ[ptr]) * blend;
          currentZ[ptr] = z;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          ptr++;
        }
      }

      const span = Math.max(0.25, maxZ - minZ);
      ptr = 0;
      for (let i = 0; i <= segments; i++) {
        const x = -range + (i / segments) * (2 * range);
        for (let j = 0; j <= segments; j++) {
          const y = -range + (j / segments) * (2 * range);
          const z = currentZ[ptr];
          const wp = m2w(x, y, z);
          positions[ptr * 3] = wp.x;
          positions[ptr * 3 + 1] = wp.y;
          positions[ptr * 3 + 2] = wp.z;

          const col = heightColor((z - minZ) / span);
          colors[ptr * 3] = col.r;
          colors[ptr * 3 + 1] = col.g;
          colors[ptr * 3 + 2] = col.b;
          ptr++;
        }
      }

      (surfGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (surfGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      surfGeo.computeVertexNormals();
    };

    updateSurface(0, 1);

    const surfMesh = new THREE.Mesh(
      surfGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.34,
        metalness: 0.12,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      }),
    );
    pivot.add(surfMesh);

    // Subtle crisp wireframe overlay synced to the same geometry
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const wireMesh = new THREE.Mesh(surfGeo, wireMat);
    wireMesh.position.y = 0.012;
    pivot.add(wireMesh);

    // Delicate brushed-brass accent orbital ring (fits cleanly inside viewport)
    const ringGeo = new THREE.TorusGeometry(2.85, 0.012, 12, 96);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.25,
        metalness: 0.65,
        transparent: true,
        opacity: 0.55,
      }),
    );
    ring.rotation.x = Math.PI / 2 - 0.18;
    ring.rotation.y = 0.22;
    ring.position.y = -0.1;
    pivot.add(ring);

    // Crisp orthonormal triad accent arrows hovering at the front corner (never clipped inside surfaces)
    const origin = new THREE.Vector3(-2.3, -1.42, 2.3);
    pivot.add(makeVectorArrow(origin, new THREE.Vector3(-1.35, -1.42, 2.3), '#059669', 0.022, 0.14, 0.06));
    pivot.add(makeVectorArrow(origin, new THREE.Vector3(-2.3, -0.45, 2.3), '#1D4ED8', 0.022, 0.14, 0.06));
    pivot.add(makeVectorArrow(origin, new THREE.Vector3(-2.3, -1.42, 1.35), '#DC2626', 0.022, 0.14, 0.06));

    // Ambient mathematical lattice particles (very light count)
    const pCount = isSoftwareGl || isSmallScreen ? 40 : 88;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 2.6 + Math.random() * 1.9;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = -0.9 + Math.random() * 2.7;
      pPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0x1d4ed8,
        size: 0.055,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    scene.add(particles);

    // OrbitControls: allow drag-to-spin, disable zoom so page scrolling feels natural
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, -0.1, 0);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.autoRotate = !reducedMotion && !isSoftwareGl;
    controls.autoRotateSpeed = 1.0; // ~1 full revolution per 60 seconds at 60fps
    controls.update();

    let isDragging = false;
    let userInteracted = false;
    const onControlStart = () => {
      isDragging = true;
      if (!userInteracted) {
        userInteracted = true;
        controls.autoRotate = false;
      }
    };
    const onControlEnd = () => {
      isDragging = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // Pointer parallax target (only active when not dragging OrbitControls)
    let ptrX = 0;
    let ptrY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ptrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ptrY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      ptrX = 0;
      ptrY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    let disposed = false;
    let isVisible = true;
    let raf = 0;
    let staticRaf = 0;
    let last = performance.now();
    let elapsed = 0;
    const staticMode = reducedMotion || isSoftwareGl;
    const activeRenderer = renderer;

    const scheduleStaticRender = () => {
      if (disposed || staticRaf) return;
      staticRaf = requestAnimationFrame(() => {
        staticRaf = 0;
        if (disposed) return;
        controls.update();
        activeRenderer.render(scene, camera);
      });
    };

    if (staticMode) {
      controls.addEventListener('change', scheduleStaticRender);
      applyModeRef.current = () => {
        if (disposed) return;
        updateSurface(0, 1);
        scheduleStaticRender();
      };
      updateSurface(0, 1);
      activeRenderer.render(scene, camera);
    } else {
      applyModeRef.current = null;
      const tick = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        if (isVisible) {
          elapsed += dt;
          updateSurface(elapsed * 1.15, Math.min(1, dt * 6));
          if (!isDragging && !userInteracted) {
            // Subtle pointer parallax while user hasn't taken manual camera control
            pivot.rotation.x += (ptrY * 0.06 - pivot.rotation.x) * Math.min(1, dt * 3.2);
            pivot.rotation.z += (-ptrX * 0.05 - pivot.rotation.z) * Math.min(1, dt * 3.2);
          }
          ring.rotation.z = elapsed * 0.12;
          particles.rotation.y = -elapsed * 0.04;
          controls.update();
          activeRenderer.render(scene, camera);
        }

        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    const onContextRestored = () => {
      setFallback(false);
      updateSurface(staticMode ? 0 : elapsed * 1.15, 1);
      activeRenderer.render(scene, camera);
    };
    activeRenderer.domElement.addEventListener('webglcontextlost', onContextLost);
    activeRenderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 160);
      const h = Math.max(container.clientHeight, 160);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      activeRenderer.setSize(w, h);
      if (staticMode) scheduleStaticRender();
      else activeRenderer.render(scene, camera);
    });
    ro.observe(container);

    // Pause animation automatically when scrolled out of view
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    return () => {
      disposed = true;
      applyModeRef.current = null;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(staticRaf);
      ro.disconnect();
      io.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      if (staticMode) {
        controls.removeEventListener('change', scheduleStaticRender);
      }
      activeRenderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      activeRenderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObject3D(scene);
      envTex?.dispose();
      activeRenderer.dispose();
      if (activeRenderer.domElement.parentNode === container) {
        container.removeChild(activeRenderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <img
        src="/src/assets/images/hero_math_3d_studio_1797752533227.jpg"
        alt="Minh họa đẳng cự 3D mặt yên ngựa, lưới tọa độ và các vectơ không gian"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }

  const activeInfo = HERO_MODES.find((m) => m.id === mode) ?? HERO_MODES[0];

  return (
    <div className="absolute inset-0 h-full w-full select-none bg-gradient-to-br from-[#F1F5F9] via-[#E8EEF6] to-[#E2EBF5]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Quiet formula caption top-left */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 rounded-lg border border-slate-200/90 bg-white/92 px-3 py-1.5 shadow-xs">
        <p className="font-mono text-[11px] font-medium text-slate-700">{activeInfo.formula}</p>
      </div>

      {/* Subtle hint top-right */}
      <div className="pointer-events-none absolute top-3.5 right-3.5 z-10 hidden rounded-md border border-slate-200/80 bg-white/90 px-2.5 py-1 text-[10px] font-medium text-slate-500 sm:block">
        Kéo để xoay 3D
      </div>

      {/* Clean surface mode switcher bottom-center */}
      <div className="absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-slate-200/90 bg-white/92 p-1 shadow-xs">
        {HERO_MODES.map((item) => {
          const active = item.id === mode;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`min-h-[32px] rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
