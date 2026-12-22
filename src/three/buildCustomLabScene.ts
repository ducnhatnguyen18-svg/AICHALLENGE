import * as THREE from 'three';
import { formatNum } from '../lib/mathEngine';
import { compileSafeExpr, evalNumericExpr, evalSimpsonIntegral } from '../lib/safeExpr';
import type { CustomLabSpec } from '../types/customLab';
import type { LiveMetric, ParamValues } from '../types/math';
import {
  m2w,
  makeContourSegments,
  makeCoordinateAxes,
  makeDashedLine,
  makeParallelepiped,
  makeSurfaceMesh,
  makeTextSprite,
  makeTubeCurve,
  makeVectorArrow,
} from './helpers';

function hexToNum(raw: string | undefined, fallback = 0x1d4ed8): number {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  return parseInt(cleaned, 16);
}

function clampVal(v: number, limit: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-limit, Math.min(limit, v));
}

export function buildCustomLabDefaultCamera(spec: CustomLabSpec): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  if (spec.scene.camera?.pos && spec.scene.camera?.target) {
    return spec.scene.camera;
  }
  if (spec.scene.mode === '2d') {
    return { pos: [0.3, 1.4, 7.2], target: [0.2, 0.4, 0] };
  }
  return { pos: [5.0, 4.0, 5.2], target: [0, 0.3, 0] };
}

export function buildCustomLabScene(
  spec: CustomLabSpec,
  params: ParamValues,
  showGrid = true,
): THREE.Group {
  const root = new THREE.Group();
  const paramKeys = spec.parameters.map((p) => p.key);
  const varsBase: Record<string, number> = { ...params };
  const is2D = spec.scene.mode === '2d';
  const zClamp = Math.max(2, Math.min(8, spec.scene.zClamp ?? 3.6));
  const xMin = Number.isFinite(spec.scene.xMin) ? spec.scene.xMin : -2.6;
  const xMax = Number.isFinite(spec.scene.xMax) ? spec.scene.xMax : 2.6;
  const yMin = Number.isFinite(spec.scene.yMin) ? spec.scene.yMin : -2.6;
  const yMax = Number.isFinite(spec.scene.yMax) ? spec.scene.yMax : 2.6;
  const axisSize = Math.max(
    2.6,
    Math.min(4.2, Math.max(Math.abs(xMin), Math.abs(xMax), Math.abs(yMin), Math.abs(yMax)) + 0.3),
  );

  root.add(makeCoordinateAxes(axisSize, is2D ? 'xy-2d' : 'xyz-up', showGrid));

  const halfRange = Math.max(1.2, Math.min(3.5, Math.max(Math.abs(xMin), Math.abs(xMax), Math.abs(yMin), Math.abs(yMax))));

  for (const el of spec.scene.elements ?? []) {
    try {
      switch (el.type) {
        case 'curve2d': {
          const fn = compileSafeExpr(el.expr, paramKeys);
          if (!fn) break;
          const lo = el.xMin ? evalNumericExpr(el.xMin, varsBase, paramKeys, xMin) : xMin;
          const hi = el.xMax ? evalNumericExpr(el.xMax, varsBase, paramKeys, xMax) : xMax;
          if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 0.02) break;
          const zOff = el.zOffset ?? 0;
          const pts: THREE.Vector3[] = [];
          const samples = 96;
          for (let i = 0; i <= samples; i++) {
            const x = lo + (i / samples) * (hi - lo);
            const y = fn({ ...varsBase, x });
            if (Number.isFinite(y) && Math.abs(y) < zClamp * 2.5) {
              const clampedY = clampVal(y, zClamp);
              pts.push(is2D ? new THREE.Vector3(x, clampedY, zOff) : m2w(x, clampedY, zOff));
            }
          }
          if (pts.length >= 2) {
            if (el.dashed) {
              root.add(makeDashedLine(pts, el.color || '#DC2626', 0.12, 0.07));
            } else {
              root.add(makeTubeCurve(pts, el.color || '#0F766E', el.radius ?? 0.045));
            }
          }
          if (el.label && pts.length > 0) {
            const lbl = makeTextSprite(el.label, el.color || '#0F766E', 0.3);
            const endPt = pts[Math.floor(pts.length * 0.85)];
            lbl.position.copy(endPt).add(new THREE.Vector3(0, 0.28, 0.05));
            root.add(lbl);
          }
          break;
        }

        case 'area2d': {
          const topFn = compileSafeExpr(el.exprTop, paramKeys);
          if (!topFn) break;
          const botFn = el.exprBottom ? compileSafeExpr(el.exprBottom, paramKeys) : null;
          const a = evalNumericExpr(el.aExpr, varsBase, paramKeys, 0);
          const b = evalNumericExpr(el.bExpr, varsBase, paramKeys, 2);
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 0.02) break;

          const segs = 64;
          const verts: number[] = [];
          for (let i = 0; i < segs; i++) {
            const x0 = lo + (i / segs) * (hi - lo);
            const x1 = lo + ((i + 1) / segs) * (hi - lo);
            const t0 = clampVal(topFn({ ...varsBase, x: x0 }), zClamp);
            const t1 = clampVal(topFn({ ...varsBase, x: x1 }), zClamp);
            const b0 = botFn ? clampVal(botFn({ ...varsBase, x: x0 }), zClamp) : 0;
            const b1 = botFn ? clampVal(botFn({ ...varsBase, x: x1 }), zClamp) : 0;
            if (is2D) {
              verts.push(
                x0, b0, -0.02, x1, b1, -0.02, x0, t0, -0.02,
                x1, b1, -0.02, x1, t1, -0.02, x0, t0, -0.02,
              );
            } else {
              const p00 = m2w(x0, b0, 0);
              const p10 = m2w(x1, b1, 0);
              const p01 = m2w(x0, t0, 0);
              const p11 = m2w(x1, t1, 0);
              verts.push(
                p00.x, p00.y, p00.z, p10.x, p10.y, p10.z, p01.x, p01.y, p01.z,
                p10.x, p10.y, p10.z, p11.x, p11.y, p11.z, p01.x, p01.y, p01.z,
              );
            }
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
          geo.computeVertexNormals();
          root.add(
            new THREE.Mesh(
              geo,
              new THREE.MeshBasicMaterial({
                color: hexToNum(el.color, 0x0d9488),
                transparent: true,
                opacity: el.opacity ?? 0.28,
                side: THREE.DoubleSide,
                depthWrite: false,
              }),
            ),
          );
          break;
        }

        case 'revolution3d': {
          const rFn = compileSafeExpr(el.expr, paramKeys);
          if (!rFn) break;
          const a = evalNumericExpr(el.aExpr, varsBase, paramKeys, -1);
          const b = evalNumericExpr(el.bExpr, varsBase, paramKeys, 2);
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 0.04) break;
          const sweepDeg = el.sweepDegExpr
            ? Math.max(15, Math.min(360, evalNumericExpr(el.sweepDegExpr, varsBase, paramKeys, 360)))
            : 360;
          const sweepRad = (sweepDeg * Math.PI) / 180;

          const profile: THREE.Vector2[] = [];
          const steps = 40;
          for (let i = 0; i <= steps; i++) {
            const x = lo + (i / steps) * (hi - lo);
            const r = Math.max(0.005, Math.min(2.6, Math.abs(rFn({ ...varsBase, x }))));
            if (Number.isFinite(r)) {
              profile.push(new THREE.Vector2(r, x));
            }
          }
          if (profile.length < 2) break;
          const lathe = new THREE.LatheGeometry(profile, 40, 0, sweepRad);
          // Rotate so revolution axis aligns with world X axis
          lathe.rotateZ(-Math.PI / 2);
          const mat = new THREE.MeshStandardMaterial({
            color: hexToNum(el.color, 0x0d9488),
            roughness: 0.32,
            metalness: 0.12,
            side: THREE.DoubleSide,
            transparent: (el.opacity ?? 0.78) < 0.99,
            opacity: el.opacity ?? 0.78,
          });
          root.add(new THREE.Mesh(lathe, mat));
          break;
        }

        case 'surface3d': {
          const fn = compileSafeExpr(el.expr, paramKeys);
          if (!fn) break;
          const evalXY = (x: number, y: number) => clampVal(fn({ ...varsBase, x, y }), zClamp);

          if (el.colorMode === 'solid' && el.color) {
            const segs = 40;
            const verts = (segs + 1) * (segs + 1);
            const positions = new Float32Array(verts * 3);
            let ptr = 0;
            for (let i = 0; i <= segs; i++) {
              const x = -halfRange + (i / segs) * (2 * halfRange);
              for (let j = 0; j <= segs; j++) {
                const y = -halfRange + (j / segs) * (2 * halfRange);
                const wp = m2w(x, y, evalXY(x, y));
                positions[ptr * 3] = wp.x;
                positions[ptr * 3 + 1] = wp.y;
                positions[ptr * 3 + 2] = wp.z;
                ptr++;
              }
            }
            const idx: number[] = [];
            const stride = segs + 1;
            for (let i = 0; i < segs; i++) {
              for (let j = 0; j < segs; j++) {
                const a = i * stride + j;
                const b = (i + 1) * stride + j;
                const c = (i + 1) * stride + (j + 1);
                const d = i * stride + (j + 1);
                idx.push(a, b, d, b, c, d);
              }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geo.setIndex(idx);
            geo.computeVertexNormals();
            root.add(
              new THREE.Mesh(
                geo,
                new THREE.MeshStandardMaterial({
                  color: hexToNum(el.color, 0x2563eb),
                  transparent: (el.opacity ?? 0.65) < 0.99,
                  opacity: el.opacity ?? 0.65,
                  side: THREE.DoubleSide,
                  roughness: 0.38,
                  depthWrite: (el.opacity ?? 0.65) > 0.8,
                }),
              ),
            );
          } else {
            const { group: sg } = makeSurfaceMesh(
              evalXY,
              halfRange,
              46,
              el.opacity ?? 0.88,
              el.wireframe !== false,
            );
            root.add(sg);
          }

          if (el.contours) {
            const floorZ = -1.5;
            [-1, -0.5, 0, 0.5, 1, 1.5].forEach((lv) => {
              root.add(makeContourSegments(evalXY, lv, floorZ, halfRange, 32, 0x64748b));
            });
          }
          break;
        }

        case 'contour3d': {
          const fn = compileSafeExpr(el.expr, paramKeys);
          if (!fn) break;
          const level = evalNumericExpr(el.levelExpr, varsBase, paramKeys, 0);
          const colorHex = hexToNum(el.color, 0xe11d48);
          const evalXY = (x: number, y: number) => fn({ ...varsBase, x, y });
          if (el.onFloor !== false) {
            const fz = el.floorZ ?? -1.5;
            root.add(makeContourSegments(evalXY, level, fz + 0.02, halfRange, 40, colorHex));
          }
          if (el.onSurface && el.surfaceExpr) {
            const surfFn = compileSafeExpr(el.surfaceExpr, paramKeys);
            if (surfFn) {
              // Sample segments via marching squares at z = 0, then lift onto surfFn(x,y)
              const res = 40;
              const step = (2 * halfRange) / res;
              const segPts: number[] = [];
              const interp = (x1: number, y1: number, v1: number, x2: number, y2: number, v2: number) => {
                const dv = v2 - v1;
                const t = Math.abs(dv) < 1e-8 ? 0.5 : (level - v1) / dv;
                return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)] as const;
              };
              for (let i = 0; i < res; i++) {
                const x0 = -halfRange + i * step;
                const x1 = x0 + step;
                for (let j = 0; j < res; j++) {
                  const y0 = -halfRange + j * step;
                  const y1 = y0 + step;
                  const v00 = evalXY(x0, y0) - level;
                  const v10 = evalXY(x1, y0) - level;
                  const v11 = evalXY(x1, y1) - level;
                  const v01 = evalXY(x0, y1) - level;
                  const cross: [number, number][] = [];
                  if (v00 * v10 < 0) cross.push([...interp(x0, y0, v00 + level, x1, y0, v10 + level)]);
                  if (v10 * v11 < 0) cross.push([...interp(x1, y0, v10 + level, x1, y1, v11 + level)]);
                  if (v11 * v01 < 0) cross.push([...interp(x1, y1, v11 + level, x0, y1, v01 + level)]);
                  if (v01 * v00 < 0) cross.push([...interp(x0, y1, v01 + level, x0, y0, v00 + level)]);
                  if (cross.length >= 2) {
                    const pA = m2w(cross[0][0], cross[0][1], clampVal(surfFn({ ...varsBase, x: cross[0][0], y: cross[0][1] }), zClamp) + 0.04);
                    const pB = m2w(cross[1][0], cross[1][1], clampVal(surfFn({ ...varsBase, x: cross[1][0], y: cross[1][1] }), zClamp) + 0.04);
                    segPts.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
                  }
                }
              }
              if (segPts.length > 0) {
                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.Float32BufferAttribute(segPts, 3));
                root.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: colorHex })));
              }
            }
          }
          break;
        }

        case 'parametricCurve3d': {
          const fx = compileSafeExpr(el.xExpr, paramKeys);
          const fy = compileSafeExpr(el.yExpr, paramKeys);
          const fz = compileSafeExpr(el.zExpr, paramKeys);
          if (!fx || !fy || !fz) break;
          const pts: THREE.Vector3[] = [];
          const steps = 80;
          for (let i = 0; i <= steps; i++) {
            const t = el.tMin + (i / steps) * (el.tMax - el.tMin);
            const px = fx({ ...varsBase, t });
            const py = fy({ ...varsBase, t });
            const pz = fz({ ...varsBase, t });
            if (Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz)) {
              pts.push(
                is2D
                  ? new THREE.Vector3(clampVal(px, zClamp), clampVal(py, zClamp), clampVal(pz, 1))
                  : m2w(clampVal(px, 5), clampVal(py, 5), clampVal(pz, zClamp)),
              );
            }
          }
          if (pts.length >= 2) {
            root.add(makeTubeCurve(pts, el.color || '#E11D48', el.radius ?? 0.042));
          }
          break;
        }

        case 'vector3d': {
          const ox = evalNumericExpr(el.origin[0], varsBase, paramKeys, 0);
          const oy = evalNumericExpr(el.origin[1], varsBase, paramKeys, 0);
          const oz = evalNumericExpr(el.origin[2], varsBase, paramKeys, 0);
          const ex = evalNumericExpr(el.end[0], varsBase, paramKeys, 1);
          const ey = evalNumericExpr(el.end[1], varsBase, paramKeys, 0);
          const ez = evalNumericExpr(el.end[2], varsBase, paramKeys, 0);
          const oW = is2D ? new THREE.Vector3(ox, oy, oz) : m2w(ox, oy, oz);
          const eW = is2D ? new THREE.Vector3(ex, ey, ez) : m2w(ex, ey, ez);
          root.add(makeVectorArrow(oW, eW, el.color || '#DC2626', el.radius ?? 0.045, 0.24, 0.11, el.label));
          break;
        }

        case 'point3d': {
          const px = evalNumericExpr(el.coords[0], varsBase, paramKeys, 0);
          const py = evalNumericExpr(el.coords[1], varsBase, paramKeys, 0);
          const pz = evalNumericExpr(el.coords[2], varsBase, paramKeys, 0);
          const pW = is2D ? new THREE.Vector3(px, py, pz) : m2w(px, py, clampVal(pz, zClamp));
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(el.radius ?? 0.11, 20, 20),
            new THREE.MeshStandardMaterial({
              color: hexToNum(el.color, 0xe11d48),
              roughness: 0.22,
              metalness: 0.2,
            }),
          );
          sphere.position.copy(pW);
          if (el.label) sphere.userData.hoverLabel = el.label;
          root.add(sphere);

          if (el.dropLine) {
            const pFoot = is2D ? new THREE.Vector3(px, 0, 0) : m2w(px, py, 0);
            root.add(makeDashedLine([pW, pFoot], '#64748B', 0.09, 0.06));
          }
          if (el.label) {
            const lbl = makeTextSprite(el.label, el.color || '#BE123C', 0.34);
            lbl.position.copy(pW).add(new THREE.Vector3(0, 0.3, 0));
            root.add(lbl);
          }
          break;
        }

        case 'plane3d': {
          const a = evalNumericExpr(el.aExpr, varsBase, paramKeys, 0);
          const b = evalNumericExpr(el.bExpr, varsBase, paramKeys, 0);
          const c = evalNumericExpr(el.cExpr, varsBase, paramKeys, 1);
          const d = evalNumericExpr(el.dExpr, varsBase, paramKeys, 0);
          const nLen = Math.hypot(a, b, c);
          if (nLen < 1e-4) break;
          const nW = m2w(a / nLen, b / nLen, c / nLen).normalize();
          const dist = d / nLen;
          const pGeo = new THREE.PlaneGeometry(halfRange * 2, halfRange * 2);
          const pMesh = new THREE.Mesh(
            pGeo,
            new THREE.MeshStandardMaterial({
              color: hexToNum(el.color, 0x2563eb),
              transparent: true,
              opacity: el.opacity ?? 0.26,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          pMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nW);
          pMesh.position.copy(nW.clone().multiplyScalar(dist));
          root.add(pMesh);

          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(pGeo),
            new THREE.LineBasicMaterial({ color: hexToNum(el.color, 0x1d4ed8), transparent: true, opacity: 0.55 }),
          );
          edges.quaternion.copy(pMesh.quaternion);
          edges.position.copy(pMesh.position);
          root.add(edges);
          break;
        }

        case 'parallelepiped3d': {
          const v1: [number, number, number] = [
            evalNumericExpr(el.v1[0], varsBase, paramKeys, 1),
            evalNumericExpr(el.v1[1], varsBase, paramKeys, 0),
            evalNumericExpr(el.v1[2], varsBase, paramKeys, 0),
          ];
          const v2: [number, number, number] = [
            evalNumericExpr(el.v2[0], varsBase, paramKeys, 0),
            evalNumericExpr(el.v2[1], varsBase, paramKeys, 1),
            evalNumericExpr(el.v2[2], varsBase, paramKeys, 0),
          ];
          const v3: [number, number, number] = [
            evalNumericExpr(el.v3[0], varsBase, paramKeys, 0),
            evalNumericExpr(el.v3[1], varsBase, paramKeys, 0),
            evalNumericExpr(el.v3[2], varsBase, paramKeys, 1),
          ];
          const c = hexToNum(el.color, 0x2563eb);
          root.add(makeParallelepiped(v1, v2, v3, c, c, el.opacity ?? 0.28));
          // Also draw reference unit cube softly
          root.add(makeParallelepiped([1, 0, 0], [0, 1, 0], [0, 0, 1], 0x94a3b8, 0x94a3b8, 0.08));
          break;
        }
      }
    } catch {
      // Skip individual malformed element without crashing the whole scene
    }
  }

  return root;
}

export function computeCustomLabMetrics(
  spec: CustomLabSpec,
  params: ParamValues,
): LiveMetric[] {
  const paramKeys = spec.parameters.map((p) => p.key);
  const varsBase: Record<string, number> = { ...params };
  const out: LiveMetric[] = [];

  for (const m of spec.metrics ?? []) {
    try {
      const digits = typeof m.digits === 'number' ? m.digits : 2;
      let val = NaN;
      if (m.kind === 'integral') {
        const topFn = compileSafeExpr(m.expr, paramKeys);
        const botFn = m.lowerExpr ? compileSafeExpr(m.lowerExpr, paramKeys) : null;
        const a = evalNumericExpr(m.aExpr, varsBase, paramKeys, 0);
        const b = evalNumericExpr(m.bExpr, varsBase, paramKeys, 1);
        if (topFn) {
          val = evalSimpsonIntegral(
            (x) => topFn({ ...varsBase, x }) - (botFn ? botFn({ ...varsBase, x }) : 0),
            a,
            b,
            80,
          );
        }
      } else if (m.kind === 'revolutionVolume') {
        const rFn = compileSafeExpr(m.expr, paramKeys);
        const a = evalNumericExpr(m.aExpr, varsBase, paramKeys, 0);
        const b = evalNumericExpr(m.bExpr, varsBase, paramKeys, 1);
        if (rFn) {
          val =
            Math.PI *
            evalSimpsonIntegral(
              (x) => {
                const r = rFn({ ...varsBase, x });
                return r * r;
              },
              a,
              b,
              80,
            );
        }
      } else {
        const fn = compileSafeExpr(m.expr, paramKeys);
        if (fn) val = fn(varsBase);
      }

      const formatted = Number.isFinite(val)
        ? `${formatNum(val, digits)}${m.unit ? ` ${m.unit}` : ''}`
        : '—';
      out.push({
        label: m.label,
        value: formatted,
        tone: m.tone ?? 'neutral',
      });
    } catch {
      out.push({ label: m.label, value: '—', tone: m.tone ?? 'neutral' });
    }
  }

  return out;
}
