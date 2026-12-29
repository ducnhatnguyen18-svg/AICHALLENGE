import * as THREE from 'three';
import {
  C1_FUNCTIONS,
  EXTREMA_SURFACES,
  INTEGRAL_SURFACES,
  LS_LINE_POINTS,
  LS_PARABOLA_POINTS,
  Mat3,
  REVOLUTION_FUNCTIONS,
  RIEMANN_FUNCTIONS,
  SURFACES,
  TAYLOR_FUNCTIONS,
  Vec3,
  add3,
  buildSvdDemo,
  cross3,
  det3,
  dot3,
  evalTaylor,
  fitLineLS,
  fitParabolaLS,
  getBasisConfig,
  gramSchmidt3,
  matMul3,
  mulMatVec3,
  norm3,
  scale3,
  solve3x3,
  solveLeastSquaresPlane,
  sub3,
  symmetricEigen3,
} from '../lib/mathEngine';
import {
  buildCustomC1Func,
  buildCustomRevolutionFunc,
  buildCustomSurface,
  buildCustomTaylorFunc,
} from '../lib/formulaParser';
import { ModuleId, ParamValues } from '../types/math';
import { buildProbScene } from './buildProbScene';
import {
  heightColor,
  m2w,
  m2wVec,
  makeContourSegments,
  makeCoordinateAxes,
  makeDashedLine,
  makeParallelepiped,
  makeSolidLine,
  makeSurfaceMesh,
  makeTextSprite,
  makeTubeCurve,
  makeVectorArrow,
} from './helpers';

function lerpMat3(I: Mat3, A: Mat3, t: number): Mat3 {
  return [
    [
      I[0][0] + (A[0][0] - I[0][0]) * t,
      I[0][1] + (A[0][1] - I[0][1]) * t,
      I[0][2] + (A[0][2] - I[0][2]) * t,
    ],
    [
      I[1][0] + (A[1][0] - I[1][0]) * t,
      I[1][1] + (A[1][1] - I[1][1]) * t,
      I[1][2] + (A[1][2] - I[1][2]) * t,
    ],
    [
      I[2][0] + (A[2][0] - I[2][0]) * t,
      I[2][1] + (A[2][1] - I[2][1]) * t,
      I[2][2] + (A[2][2] - I[2][2]) * t,
    ],
  ];
}

function mulMatVec(m: Mat3, v: Vec3): Vec3 {
  return mulMatVec3(m, v);
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function buildModuleScene(
  moduleId: ModuleId,
  params: ParamValues,
  showGrid: boolean,
  customFormula?: string,
): THREE.Group {
  const root = new THREE.Group();

  switch (moduleId) {
    case 'la-transform': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const t = Math.max(0, Math.min(1, params.t ?? 1));
      const targetA: Mat3 = [
        [params.a11, params.a12, params.a13],
        [params.a21, params.a22, params.a23],
        [params.a31, params.a32, params.a33],
      ];
      const I: Mat3 = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      const M = lerpMat3(I, targetA, t);
      const d = det3(M);

      // Ghost reference unit cube
      root.add(
        makeParallelepiped([1, 0, 0], [0, 1, 0], [0, 0, 1], 0x94a3b8, 0x94a3b8, 0.08),
      );

      // Transformed grid lines in xy plane
      const gridMat = new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.35,
      });
      for (let k = -2; k <= 2; k++) {
        const p1 = m2wVec(mulMatVec(M, [k, -2, 0]));
        const p2 = m2wVec(mulMatVec(M, [k, 2, 0]));
        root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), gridMat));
        const q1 = m2wVec(mulMatVec(M, [-2, k, 0]));
        const q2 = m2wVec(mulMatVec(M, [2, k, 0]));
        root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([q1, q2]), gridMat));
      }

      // Transformed parallelepiped
      const c1: Vec3 = [M[0][0], M[1][0], M[2][0]];
      const c2: Vec3 = [M[0][1], M[1][1], M[2][1]];
      const c3: Vec3 = [M[0][2], M[1][2], M[2][2]];
      const boxFill = d < -0.02 ? 0xd97706 : Math.abs(d) < 0.05 ? 0xdc2626 : 0x2563eb;
      const boxEdge = d < -0.02 ? 0xb45309 : Math.abs(d) < 0.05 ? 0x991b1b : 0x1e40af;
      root.add(makeParallelepiped(c1, c2, c3, boxFill, boxEdge, 0.32));

      // Basis vectors
      const O = new THREE.Vector3(0, 0, 0);
      root.add(makeVectorArrow(O, m2wVec(c1), '#DC2626', 0.045, 0.25, 0.11, "î'"));
      root.add(makeVectorArrow(O, m2wVec(c2), '#059669', 0.045, 0.25, 0.11, "ĵ'"));
      root.add(makeVectorArrow(O, m2wVec(c3), '#1D4ED8', 0.045, 0.25, 0.11, "k̂'"));
      break;
    }

    case 'la-vectors': {
      root.add(makeCoordinateAxes(3.0, 'xyz-up', showGrid));
      const u: Vec3 = [params.ux, params.uy, params.uz];
      const v: Vec3 = [params.vx, params.vy, params.vz];
      const c1 = params.c1;
      const c2 = params.c2;
      const w: Vec3 = [c1 * u[0] + c2 * v[0], c1 * u[1] + c2 * v[1], c1 * u[2] + c2 * v[2]];
      const cross = cross3(u, v);

      const O = new THREE.Vector3(0, 0, 0);
      const uW = m2wVec(u);
      const vW = m2wVec(v);
      const wW = m2wVec(w);

      // Span plane patch if linearly independent
      if (norm3(cross) > 0.08) {
        const s = 1.6;
        const p0 = m2w(-s * u[0] - s * v[0], -s * u[1] - s * v[1], -s * u[2] - s * v[2]);
        const p1 = m2w(s * u[0] - s * v[0], s * u[1] - s * v[1], s * u[2] - s * v[2]);
        const p2 = m2w(s * u[0] + s * v[0], s * u[1] + s * v[1], s * u[2] + s * v[2]);
        const p3 = m2w(-s * u[0] + s * v[0], -s * u[1] + s * v[1], -s * u[2] + s * v[2]);
        const planeGeo = new THREE.BufferGeometry().setFromPoints([p0, p1, p2, p0, p2, p3]);
        planeGeo.computeVertexNormals();
        root.add(
          new THREE.Mesh(
            planeGeo,
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.14,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );

        // Parallelogram area between u and v
        const pgGeo = new THREE.BufferGeometry().setFromPoints([
          O,
          uW,
          uW.clone().add(vW),
          O,
          uW.clone().add(vW),
          vW,
        ]);
        pgGeo.computeVertexNormals();
        root.add(
          new THREE.Mesh(
            pgGeo,
            new THREE.MeshStandardMaterial({
              color: 0x059669,
              transparent: true,
              opacity: 0.24,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
      }

      // Dashed parallelogram for c1*u + c2*v
      const c1u = m2w(c1 * u[0], c1 * u[1], c1 * u[2]);
      const c2v = m2w(c2 * v[0], c2 * v[1], c2 * v[2]);
      root.add(makeDashedLine([c1u, wW], '#D97706'));
      root.add(makeDashedLine([c2v, wW], '#D97706'));

      root.add(makeVectorArrow(O, uW, '#1D4ED8', 0.048, 0.26, 0.115, 'u'));
      root.add(makeVectorArrow(O, vW, '#059669', 0.048, 0.26, 0.115, 'v'));
      root.add(makeVectorArrow(O, wW, '#D97706', 0.04, 0.22, 0.1, 'w'));

      if (params.showCross > 0.5 && norm3(cross) > 0.1) {
        const clampedCross: Vec3 =
          norm3(cross) > 2.6
            ? [
                (cross[0] / norm3(cross)) * 2.6,
                (cross[1] / norm3(cross)) * 2.6,
                (cross[2] / norm3(cross)) * 2.6,
              ]
            : cross;
        root.add(makeVectorArrow(O, m2wVec(clampedCross), '#DC2626', 0.042, 0.24, 0.11, 'u×v'));
      }

      if (params.showProj > 0.5 && norm3(u) > 0.1) {
        const k = dot3(u, v) / dot3(u, u);
        const proj = m2w(k * u[0], k * u[1], k * u[2]);
        root.add(makeDashedLine([vW, proj], '#475569', 0.08, 0.06));
        const dotMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }),
        );
        dotMesh.position.copy(proj);
        root.add(dotMesh);
      }
      break;
    }

    case 'la-eigen': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const viewMode = Math.round(params.viewMode ?? 0);

      if (viewMode === 1) {
        // Quadratic form f(x, y) = s11*x² + 2*s12*xy + s22*y²
        const a = params.s11;
        const b = params.s12;
        const c = params.s22;
        const qf = (x: number, y: number) => {
          const val = 0.35 * (a * x * x + 2 * b * x * y + c * y * y);
          return Math.max(-2.4, Math.min(2.4, val));
        };
        const range = 2.0;
        const { group: surfGroup } = makeSurfaceMesh(qf, range, 52, 0.88, true);
        root.add(surfGroup);

        // Reference z = 0 plane
        const zPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(range * 2.15, range * 2.15),
          new THREE.MeshStandardMaterial({
            color: 0x64748b,
            transparent: true,
            opacity: 0.14,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        zPlane.rotation.x = -Math.PI / 2;
        root.add(zPlane);

        // Level curve f(x,y) = 0 projected on floor and surface
        root.add(makeContourSegments(qf, 0, -1.65, range, 44, 0x475569));
        root.add(makeContourSegments(qf, 0, 0.02, range, 44, 0xdc2626));

        const originDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 20, 20),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }),
        );
        root.add(originDot);
        break;
      }

      const t = Math.max(0, Math.min(1, params.t ?? 1));
      const targetA: Mat3 = [
        [params.s11, params.s12, 0],
        [params.s12, params.s22, params.s23],
        [0, params.s23, params.s33],
      ];
      const I: Mat3 = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      const M = lerpMat3(I, targetA, t);
      const eig = symmetricEigen3(targetA);

      // Reference unit sphere wireframe
      const refSphere = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 14),
        new THREE.MeshBasicMaterial({
          color: 0x64748b,
          wireframe: true,
          transparent: true,
          opacity: 0.16,
        }),
      );
      root.add(refSphere);

      // Transformed ellipsoid
      const ellipGeo = new THREE.SphereGeometry(1, 36, 26);
      const posAttr = ellipGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        // Convert Three.js unit point back to math (x, y, z)
        const mx = posAttr.getZ(i);
        const my = posAttr.getX(i);
        const mz = posAttr.getY(i);
        const out = mulMatVec(M, [mx, my, mz]);
        const wp = m2wVec(out);
        posAttr.setXYZ(i, wp.x, wp.y, wp.z);
      }
      ellipGeo.computeVertexNormals();
      const ellipMesh = new THREE.Mesh(
        ellipGeo,
        new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          roughness: 0.35,
          metalness: 0.12,
          transparent: true,
          opacity: 0.42,
        }),
      );
      ellipMesh.castShadow = true;
      root.add(ellipMesh);

      // Subtle wireframe over ellipsoid
      const ellipWire = new THREE.LineSegments(
        new THREE.WireframeGeometry(ellipGeo),
        new THREE.LineBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.14 }),
      );
      root.add(ellipWire);

      // Eigenvectors + infinite eigen-lines
      const colors = ['#DC2626', '#059669', '#1D4ED8'];
      const labels = ['v₁', 'v₂', 'v₃'];
      const O = new THREE.Vector3(0, 0, 0);
      eig.values.forEach((lambda, idx) => {
        const v = eig.vectors[idx];
        const curScale = 1 + (lambda - 1) * t;
        const endMath: Vec3 = [v[0] * curScale, v[1] * curScale, v[2] * curScale];
        root.add(
          makeDashedLine(
            [m2w(-v[0] * 2.5, -v[1] * 2.5, -v[2] * 2.5), m2w(v[0] * 2.5, v[1] * 2.5, v[2] * 2.5)],
            colors[idx],
            0.12,
            0.1,
          ),
        );
        root.add(
          makeVectorArrow(
            O,
            m2wVec(endMath),
            colors[idx],
            0.048,
            0.26,
            0.115,
            `${labels[idx]} (λ=${Number.isFinite(lambda) ? lambda.toFixed(1) : '0.0'})`,
          ),
        );
      });
      break;
    }

    case 'la-orthogonal': {
      root.add(makeCoordinateAxes(2.9, 'xyz-up', showGrid));
      const v1: Vec3 = [params.v1x, params.v1y, params.v1z];
      const v2: Vec3 = [params.v2x, params.v2y, params.v2z];
      const v3: Vec3 = [params.v3x, params.v3y, params.v3z];
      const t = Math.max(0, Math.min(1, params.t ?? 1));
      const doNorm = (params.normalize ?? 0) > 0.5;
      const gs = gramSchmidt3(v1, v2, v3);
      const targets = doNorm ? gs.w : gs.u;

      const O = new THREE.Vector3(0, 0, 0);
      const origVectors: Vec3[] = [v1, v2, v3];
      const colors = ['#DC2626', '#059669', '#1D4ED8'];
      const labels = doNorm ? ['w₁', 'w₂', 'w₃'] : ['u₁', 'u₂', 'u₃'];

      // Translucent span plane of v1, v2 (same as span of u1, u2)
      const cross12 = cross3(v1, v2);
      if (norm3(cross12) > 0.08) {
        const e1 = scale3(v1, 1 / Math.max(0.01, norm3(v1)));
        const n12 = scale3(cross12, 1 / norm3(cross12));
        const e2 = cross3(n12, e1);
        const s = 2.2;
        const p0 = m2wVec(add3(scale3(e1, -s), scale3(e2, -s)));
        const p1 = m2wVec(add3(scale3(e1, s), scale3(e2, -s)));
        const p2 = m2wVec(add3(scale3(e1, s), scale3(e2, s)));
        const p3 = m2wVec(add3(scale3(e1, -s), scale3(e2, s)));
        const pGeo = new THREE.BufferGeometry().setFromPoints([p0, p1, p2, p0, p2, p3]);
        pGeo.computeVertexNormals();
        root.add(
          new THREE.Mesh(
            pGeo,
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.14,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
      }

      // Faint original vectors v1, v2, v3
      origVectors.forEach((orig, i) => {
        if (norm3(orig) < 0.05) return;
        root.add(
          makeVectorArrow(O, m2wVec(orig), '#94A3B8', 0.025, 0.16, 0.075, `v${i + 1}`),
        );
      });

      // Interpolated orthogonal/orthonormal vectors
      origVectors.forEach((orig, i) => {
        const cur = lerpVec3(orig, targets[i], t);
        if (norm3(cur) < 0.05) return;
        root.add(makeVectorArrow(O, m2wVec(cur), colors[i], 0.048, 0.25, 0.115, labels[i]));

        if (i >= 1 && t > 0.04 && norm3(sub3(orig, cur)) > 0.04) {
          root.add(makeDashedLine([m2wVec(orig), m2wVec(cur)], '#D97706', 0.09, 0.07));
        }
      });

      // Right-angle corner marker between u1 and u2 near completion
      if (gs.independent && t > 0.85) {
        const s = 0.28;
        const a = scale3(gs.w[0], s);
        const b = scale3(gs.w[1], s);
        root.add(
          makeSolidLine([m2wVec(a), m2wVec(add3(a, b)), m2wVec(b)], 0x0f172a, 0.7),
        );
      }
      break;
    }

    case 'la-least-squares': {
      const mode = Math.round(params.lsMode ?? 0);

      if (mode === 0) {
        root.add(makeCoordinateAxes(3.4, 'xyz-up', showGrid));
        const a1: Vec3 = [1.0, 2.0, 0.0];
        const a2: Vec3 = [0.0, -1.0, 3.0];
        const b: Vec3 = [params.bx, params.by, params.bz];
        const res = solveLeastSquaresPlane(a1, a2, b);
        const O = new THREE.Vector3(0, 0, 0);

        // Draw C(A) plane spanned by orthonormal basis of (a1, a2)
        const nVec = cross3(a1, a2);
        const nLen = norm3(nVec);
        if (nLen > 0.05) {
          const e1 = scale3(a1, 1 / norm3(a1));
          const nUnit = scale3(nVec, 1 / nLen);
          const e2 = cross3(nUnit, e1);
          const s = 3.2;
          const p0 = m2wVec(add3(scale3(e1, -s), scale3(e2, -s)));
          const p1 = m2wVec(add3(scale3(e1, s), scale3(e2, -s)));
          const p2 = m2wVec(add3(scale3(e1, s), scale3(e2, s)));
          const p3 = m2wVec(add3(scale3(e1, -s), scale3(e2, s)));
          const pGeo = new THREE.BufferGeometry().setFromPoints([p0, p1, p2, p0, p2, p3]);
          pGeo.computeVertexNormals();
          root.add(
            new THREE.Mesh(
              pGeo,
              new THREE.MeshStandardMaterial({
                color: 0x2563eb,
                transparent: true,
                opacity: 0.2,
                side: THREE.DoubleSide,
                depthWrite: false,
              }),
            ),
          );
        }

        // Column basis arrows a1, a2
        root.add(makeVectorArrow(O, m2wVec(a1), '#2563EB', 0.04, 0.22, 0.1, 'a₁'));
        root.add(makeVectorArrow(O, m2wVec(a2), '#0F766E', 0.04, 0.22, 0.1, 'a₂'));

        // Target b, projection p, residual e = b - p
        const bW = m2wVec(b);
        const pW = m2wVec(res.p);
        root.add(makeVectorArrow(O, bW, '#DC2626', 0.05, 0.25, 0.115, 'b'));
        root.add(makeVectorArrow(O, pW, '#059669', 0.05, 0.25, 0.115, 'p = Ax̂'));
        root.add(makeDashedLine([pW, bW], '#D97706', 0.1, 0.07));

        const pSphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 20, 20),
          new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.25 }),
        );
        pSphere.position.copy(pW);
        root.add(pSphere);

        // Residual midpoint label
        if (res.errorNorm > 0.18) {
          const mid = pW.clone().add(bW).multiplyScalar(0.5);
          const eLbl = makeTextSprite('e = b−p', '#B45309', 0.34);
          eLbl.position.copy(mid).add(new THREE.Vector3(0.22, 0.12, 0));
          root.add(eLbl);

          // Right-angle corner mark at p
          const eDir = scale3(res.e, 1 / res.errorNorm);
          const planeDir =
            norm3(res.p) > 0.2
              ? scale3(res.p, -1 / norm3(res.p))
              : scale3(a1, 1 / norm3(a1));
          const rSize = 0.26;
          const r1 = add3(res.p, scale3(eDir, rSize));
          const r2 = add3(r1, scale3(planeDir, rSize));
          const r3 = add3(res.p, scale3(planeDir, rSize));
          root.add(makeSolidLine([m2wVec(r1), m2wVec(r2), m2wVec(r3)], 0xd97706, 0.9));
        }
      } else {
        // 2D least squares curve fitting (Line or Parabola)
        root.add(makeCoordinateAxes(3.2, 'xy-2d', showGrid));
        const yScale = 0.25;
        const pts = mode === 1 ? LS_LINE_POINTS : LS_PARABOLA_POINTS;
        const evalFit =
          mode === 1
            ? (() => {
                const { C, D } = fitLineLS(pts);
                return (t: number) => C + D * t;
              })()
            : (() => {
                const { C, D, E } = fitParabolaLS(pts);
                return (t: number) => C + D * t + E * t * t;
              })();

        // Fitted curve
        const curvePts: THREE.Vector3[] = [];
        for (let i = 0; i <= 80; i++) {
          const t = -2.2 + (i / 80) * 5.0;
          const y = evalFit(t) * yScale;
          curvePts.push(new THREE.Vector3(t, Math.max(-2.6, Math.min(2.6, y)), 0));
        }
        root.add(makeTubeCurve(curvePts, '#0F766E', 0.048));

        // Data points & vertical residual bars
        pts.forEach(([tx, by]) => {
          const py = by * yScale;
          const hy = evalFit(tx) * yScale;
          const ptPos = new THREE.Vector3(tx, py, 0.04);
          const hatPos = new THREE.Vector3(tx, hy, 0.04);

          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 20, 20),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.2 }),
          );
          sphere.position.copy(ptPos);
          root.add(sphere);

          root.add(makeDashedLine([ptPos, hatPos], '#D97706', 0.08, 0.05));

          const hatDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 14, 14),
            new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.3 }),
          );
          hatDot.position.copy(hatPos);
          root.add(hatDot);

          const lbl = makeTextSprite(`(${tx}, ${by})`, '#DC2626', 0.3);
          lbl.position.set(tx, py + (by >= 0 ? 0.34 : -0.34), 0.08);
          root.add(lbl);
        });

        const scaleNote = makeTextSprite('Trục dọc tỷ lệ 1:4', '#64748B', 0.28);
        scaleNote.position.set(1.65, -2.15, 0);
        root.add(scaleNote);
      }
      break;
    }

    case 'la-svd': {
      root.add(makeCoordinateAxes(2.9, 'xyz-up', showGrid));
      const svd = buildSvdDemo(params);
      const t = Math.max(0, Math.min(3, params.t ?? 3));
      const I: Mat3 = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      const Sigma: Mat3 = [
        [svd.sigmas[0], 0, 0],
        [0, svd.sigmas[1], 0],
        [0, 0, svd.sigmas[2]],
      ];

      let M: Mat3;
      if (t <= 1) {
        M = lerpMat3(I, svd.VT, t);
      } else if (t <= 2) {
        M = matMul3(lerpMat3(I, Sigma, t - 1), svd.VT);
      } else {
        M = matMul3(lerpMat3(I, svd.U, t - 2), matMul3(Sigma, svd.VT));
      }

      // Reference unit sphere wireframe
      root.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(1, 20, 14),
          new THREE.MeshBasicMaterial({
            color: 0x64748b,
            wireframe: true,
            transparent: true,
            opacity: 0.16,
          }),
        ),
      );

      // Transformed sphere A = U Σ Vᵀ
      const geo = new THREE.SphereGeometry(1, 36, 26);
      const posAttr = geo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const mx = posAttr.getZ(i);
        const my = posAttr.getX(i);
        const mz = posAttr.getY(i);
        const out = mulMatVec(M, [mx, my, mz]);
        const wp = m2wVec(out);
        posAttr.setXYZ(i, wp.x, wp.y, wp.z);
      }
      geo.computeVertexNormals();
      root.add(
        new THREE.Mesh(
          geo,
          new THREE.MeshStandardMaterial({
            color: 0x1d4ed8,
            roughness: 0.36,
            metalness: 0.12,
            transparent: true,
            opacity: 0.42,
          }),
        ),
      );
      root.add(
        new THREE.LineSegments(
          new THREE.WireframeGeometry(geo),
          new THREE.LineBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.14 }),
        ),
      );

      // Right-singular vectors v_i (rows of Vᵀ) tracked through M
      const O = new THREE.Vector3(0, 0, 0);
      const axisColors = ['#DC2626', '#059669', '#D97706'];
      const axisLabels =
        t < 1 ? ['v₁', 'v₂', 'v₃'] : t < 2 ? ['σ₁e₁', 'σ₂e₂', 'σ₃e₃'] : ['σ₁u₁', 'σ₂u₂', 'σ₃u₃'];
      for (let i = 0; i < 3; i++) {
        const vRow: Vec3 = [svd.VT[i][0], svd.VT[i][1], svd.VT[i][2]];
        const end = mulMatVec(M, vRow);
        if (norm3(end) > 0.06) {
          root.add(makeVectorArrow(O, m2wVec(end), axisColors[i], 0.046, 0.24, 0.11, axisLabels[i]));
        }
      }
      break;
    }

    case 'la-basis': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const mode = Math.round(params.basisMode ?? 0);
      const tilt = params.tilt ?? 1;
      const { F, vE, vF } = getBasisConfig(mode, tilt);

      const f1: Vec3 = [F[0][0], F[1][0], F[2][0]];
      const f2: Vec3 = [F[0][1], F[1][1], F[2][1]];
      const f3: Vec3 = [F[0][2], F[1][2], F[2][2]];
      const O = new THREE.Vector3(0, 0, 0);

      // Skewed coordinate grid in span(f1, f2)
      const skewMat = new THREE.LineBasicMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: 0.28,
      });
      for (let k = -2; k <= 2; k++) {
        const p1 = m2wVec(add3(scale3(f1, k), scale3(f2, -2)));
        const p2 = m2wVec(add3(scale3(f1, k), scale3(f2, 2)));
        root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), skewMat));
        const q1 = m2wVec(add3(scale3(f1, -2), scale3(f2, k)));
        const q2 = m2wVec(add3(scale3(f1, 2), scale3(f2, k)));
        root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([q1, q2]), skewMat));
      }

      // Basis vectors of F
      root.add(makeVectorArrow(O, m2wVec(f1), '#2563EB', 0.044, 0.22, 0.1, 'f₁'));
      root.add(makeVectorArrow(O, m2wVec(f2), '#059669', 0.044, 0.22, 0.1, 'f₂'));
      root.add(makeVectorArrow(O, m2wVec(f3), '#6366F1', 0.044, 0.22, 0.1, 'f₃'));

      // Fixed geometric vector v
      const vW = m2wVec(vE);
      root.add(makeVectorArrow(O, vW, '#DC2626', 0.056, 0.26, 0.12, 'v'));

      // Coordinate decomposition box along F
      if (vF) {
        const c1 = scale3(f1, vF[0]);
        const c12 = add3(c1, scale3(f2, vF[1]));
        const c2 = scale3(f2, vF[1]);
        const c3 = scale3(f3, vF[2]);
        root.add(makeDashedLine([m2wVec(c1), m2wVec(c12), vW], '#D97706', 0.09, 0.06));
        root.add(makeDashedLine([m2wVec(c2), m2wVec(c12)], '#D97706', 0.09, 0.06));
        root.add(makeDashedLine([m2wVec(c3), vW], '#D97706', 0.09, 0.06));
        [c1, c2, c3].forEach((pt) => {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 14, 14),
            new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 }),
          );
          dot.position.copy(m2wVec(pt));
          root.add(dot);
        });
      }
      break;
    }

    case 'la-systems': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const mode = Math.round(params.sysMode);
      const viewMode = Math.round(params.viewMode ?? 0);
      let A: Mat3;
      let b: Vec3;
      if (mode === 0) {
        A = [
          [1, 0.2, 0.1],
          [0.1, 1, -0.2],
          [-0.2, 0.1, 1],
        ];
        b = [params.d1, params.d2, params.d3];
      } else if (mode === 1) {
        A = [
          [1, 0, 0.5],
          [0, 1, -0.5],
          [1, 1, 0],
        ];
        b = [params.d1, params.d2, params.d1 + params.d2];
      } else {
        A = [
          [0.2, 0.2, 1],
          [1, -0.5, 0.3],
          [0.2, 0.2, 1],
        ];
        b = [params.d1, params.d2, params.d1 + 1.6];
      }

      if (viewMode === 1) {
        // Column form: x₁v₁ + x₂v₂ + x₃v₃ = b
        const O = new THREE.Vector3(0, 0, 0);
        const v1: Vec3 = [A[0][0], A[1][0], A[2][0]];
        const v2: Vec3 = [A[0][1], A[1][1], A[2][1]];
        const v3: Vec3 = [A[0][2], A[1][2], A[2][2]];
        const colColors = ['#2563EB', '#059669', '#D97706'];

        root.add(makeVectorArrow(O, m2wVec(v1), colColors[0], 0.036, 0.2, 0.09, 'v₁'));
        root.add(makeVectorArrow(O, m2wVec(v2), colColors[1], 0.036, 0.2, 0.09, 'v₂'));
        root.add(makeVectorArrow(O, m2wVec(v3), colColors[2], 0.036, 0.2, 0.09, 'v₃'));
        root.add(makeVectorArrow(O, m2wVec(b), '#DC2626', 0.052, 0.26, 0.115, 'b'));

        if (mode === 0) {
          const sol = solve3x3(A, b);
          if (sol) {
            const s1 = scale3(v1, sol[0]);
            const s12 = add3(s1, scale3(v2, sol[1]));
            const s123 = add3(s12, scale3(v3, sol[2]));
            root.add(makeDashedLine([O, m2wVec(s1)], colColors[0], 0.09, 0.06));
            root.add(makeDashedLine([m2wVec(s1), m2wVec(s12)], colColors[1], 0.09, 0.06));
            root.add(makeDashedLine([m2wVec(s12), m2wVec(s123)], colColors[2], 0.09, 0.06));
          }
        } else {
          // For both mode 1 & mode 2, show the column space plane C(A)
          const normal = cross3(v1, v2);
          const nLen = norm3(normal);
          if (nLen > 0.05) {
            const e1 = scale3(v1, 1 / norm3(v1));
            const nUnit = scale3(normal, 1 / nLen);
            const e2 = cross3(nUnit, e1);
            const s = 2.8;
            const p0 = m2wVec(add3(scale3(e1, -s), scale3(e2, -s)));
            const p1 = m2wVec(add3(scale3(e1, s), scale3(e2, -s)));
            const p2 = m2wVec(add3(scale3(e1, s), scale3(e2, s)));
            const p3 = m2wVec(add3(scale3(e1, -s), scale3(e2, s)));
            const pGeo = new THREE.BufferGeometry().setFromPoints([p0, p1, p2, p0, p2, p3]);
            pGeo.computeVertexNormals();
            root.add(
              new THREE.Mesh(
                pGeo,
                new THREE.MeshStandardMaterial({
                  color: mode === 1 ? 0x059669 : 0xdc2626,
                  transparent: true,
                  opacity: 0.16,
                  side: THREE.DoubleSide,
                  depthWrite: false,
                }),
              ),
            );
          }
          if (mode === 1) {
            const s1 = scale3(v1, params.d1);
            const s12 = add3(s1, scale3(v2, params.d2));
            root.add(makeDashedLine([O, m2wVec(s1)], colColors[0], 0.09, 0.06));
            root.add(makeDashedLine([m2wVec(s1), m2wVec(s12)], colColors[1], 0.09, 0.06));
            const lbl = makeTextSprite('b ∈ C(A)', '#047857', 0.36);
            lbl.position.copy(m2wVec(b)).add(new THREE.Vector3(0, 0.35, 0));
            root.add(lbl);
          } else {
            const lbl = makeTextSprite('b ∉ C(A)', '#DC2626', 0.36);
            lbl.position.copy(m2wVec(b)).add(new THREE.Vector3(0, 0.35, 0));
            root.add(lbl);
          }
        }
        break;
      }

      const planeColors = [0x2563eb, 0x059669, 0xd97706];
      const planeSize = 4.2;

      for (let i = 0; i < 3; i++) {
        const nMath: Vec3 = [A[i][0], A[i][1], A[i][2]];
        const nLen = norm3(nMath);
        if (nLen < 1e-4) continue;
        const unitN = m2wVec([nMath[0] / nLen, nMath[1] / nLen, nMath[2] / nLen]).normalize();
        const dist = b[i] / nLen;

        const geo = new THREE.PlaneGeometry(planeSize, planeSize);
        const mat = new THREE.MeshStandardMaterial({
          color: planeColors[i],
          transparent: true,
          opacity: 0.32,
          roughness: 0.3,
          metalness: 0.05,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), unitN);
        mesh.position.copy(unitN).multiplyScalar(dist);
        root.add(mesh);

        const border = new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: planeColors[i], transparent: true, opacity: 0.8 }),
        );
        border.quaternion.copy(mesh.quaternion);
        border.position.copy(mesh.position);
        root.add(border);
      }

      // Highlight solution point or intersection line
      if (mode === 0) {
        const sol = solve3x3(A, b);
        if (sol) {
          const p = m2wVec(sol);
          const marker = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 24, 24),
            new THREE.MeshStandardMaterial({
              color: 0xdc2626,
              roughness: 0.2,
              metalness: 0.3,
            }),
          );
          marker.position.copy(p);
          marker.castShadow = true;
          root.add(marker);

          const lbl = makeTextSprite('M(x,y,z)', '#DC2626', 0.42);
          lbl.position.copy(p).add(new THREE.Vector3(0, 0.38, 0));
          root.add(lbl);
        }
      } else if (mode === 1) {
        // Param line: z = t, x = d1 - 0.5t, y = d2 + 0.5t
        const pts: THREE.Vector3[] = [];
        for (let t = -3.0; t <= 3.0; t += 0.5) {
          pts.push(m2w(params.d1 - 0.5 * t, params.d2 + 0.5 * t, t));
        }
        root.add(makeTubeCurve(pts, '#DC2626', 0.055));
      }
      break;
    }

    case 'c1-derivative': {
      root.add(makeCoordinateAxes(3.2, 'xy-2d', showGrid));
      const custom = customFormula ? buildCustomC1Func(customFormula, [-2.8, 2.8], 3.0).func : null;
      const funcIdx = Number.isFinite(params.funcIdx) ? Math.round(params.funcIdx) : 0;
      const fn = custom ?? C1_FUNCTIONS[funcIdx] ?? C1_FUNCTIONS[0];
      const [lo, hi] = fn.domain;
      const clampY = (val: number) => (Number.isFinite(val) ? Math.max(-4.5, Math.min(4.5, val)) : 0);

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 90; i++) {
        const x = lo + (i / 90) * (hi - lo);
        const y = fn.f(x);
        if (Number.isFinite(y)) {
          pts.push(new THREE.Vector3(x, clampY(y), 0));
        }
      }
      if (pts.length >= 2) {
        root.add(makeTubeCurve(pts, '#0F766E', 0.05));
      }

      if ((params.showDerivCurve ?? 0) > 0.5) {
        const dPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 90; i++) {
          const x = lo + (i / 90) * (hi - lo);
          const dy = fn.df(x);
          if (Number.isFinite(dy)) {
            const y = Math.max(-2.6, Math.min(2.6, dy));
            dPts.push(new THREE.Vector3(x, y, -0.35));
          }
        }
        if (dPts.length >= 2) {
          root.add(makeTubeCurve(dPts, '#1D4ED8', 0.032));
        }
      }

      const rawX0 = Number.isFinite(params.x0) ? params.x0 : 0.9;
      const rawH = Number.isFinite(params.h) ? Math.max(0.02, params.h) : 1.0;
      const x0 = Math.max(lo, Math.min(hi - 0.1, rawX0));
      const y0Raw = fn.f(x0);
      const y0 = Number.isFinite(y0Raw) ? clampY(y0Raw) : 0;
      const slopeRaw = fn.df(x0);
      const slope = Number.isFinite(slopeRaw) ? Math.max(-18, Math.min(18, slopeRaw)) : 0;
      const x1 = Math.min(hi, x0 + rawH);
      const y1Raw = fn.f(x1);
      const y1 = Number.isFinite(y1Raw) ? clampY(y1Raw) : y0;

      // Tangent line
      const tSpan = Math.min(1.65, 2.8 / Math.max(1, Math.abs(slope)));
      root.add(
        makeTubeCurve(
          [
            new THREE.Vector3(x0 - tSpan, y0 - slope * tSpan, 0.02),
            new THREE.Vector3(x0 + tSpan, y0 + slope * tSpan, 0.02),
          ],
          '#D97706',
          0.032,
        ),
      );

      // Secant line
      if (x1 - x0 > 0.03) {
        const secSlopeRaw = (y1 - y0) / (x1 - x0);
        const secSlope = Number.isFinite(secSlopeRaw) ? Math.max(-18, Math.min(18, secSlopeRaw)) : 0;
        const sExt = Math.min(0.8, 1.8 / Math.max(1, Math.abs(secSlope)));
        root.add(
          makeTubeCurve(
            [
              new THREE.Vector3(x0 - sExt, y0 - secSlope * sExt, 0.06),
              new THREE.Vector3(x1 + sExt, y1 + secSlope * sExt, 0.06),
            ],
            '#DC2626',
            0.026,
          ),
        );
        // Rise / run triangle
        root.add(
          makeDashedLine(
            [
              new THREE.Vector3(x0, y0, 0.05),
              new THREE.Vector3(x1, y0, 0.05),
              new THREE.Vector3(x1, y1, 0.05),
            ],
            '#475569',
          ),
        );
        const p2 = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 18, 18),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 }),
        );
        p2.position.set(x1, y1, 0.06);
        root.add(p2);
      }

      const p1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 22, 22),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.2, metalness: 0.3 }),
      );
      p1.position.set(x0, y0, 0.04);
      root.add(p1);
      break;
    }

    case 'c1-riemann': {
      root.add(makeCoordinateAxes(3.2, 'xy-2d', showGrid));
      const custom = customFormula ? buildCustomC1Func(customFormula, [-3.0, 3.0], 3.0).func : null;
      const fn = custom ?? RIEMANN_FUNCTIONS[Math.round(params.funcIdx)] ?? RIEMANN_FUNCTIONS[0];
      const a = Math.min(params.a, params.b - 0.3);
      const b = Math.max(params.b, a + 0.3);
      const n = Math.max(2, Math.round(params.n));
      const mode = Math.round(params.method);
      const dx = (b - a) / n;

      // Smooth curve ribbon
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 100; i++) {
        const x = -3.0 + (i / 100) * 6.0;
        pts.push(new THREE.Vector3(x, fn.f(x), 0.36));
      }
      root.add(makeTubeCurve(pts, '#0F766E', 0.048));

      // Extruded 3D Riemann bars using InstancedMesh
      const barGeo = new THREE.BoxGeometry(1, 1, 0.65);
      const barMat = new THREE.MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86,
      });
      const inst = new THREE.InstancedMesh(barGeo, barMat, n);
      inst.castShadow = true;
      inst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();

      for (let i = 0; i < n; i++) {
        const sx = mode === 0 ? a + i * dx : mode === 1 ? a + (i + 0.5) * dx : a + (i + 1) * dx;
        const h = Math.max(0.03, fn.f(sx));
        const cx = a + (i + 0.5) * dx;
        dummy.position.set(cx, h * 0.5, 0);
        dummy.scale.set(Math.max(0.02, dx * 0.92), h, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        color.copy(heightColor(Math.min(1, h / 2.8)));
        inst.setColorAt(i, color);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
      break;
    }

    case 'c1-revolution': {
      root.add(makeCoordinateAxes(2.8, 'xy-2d', showGrid));
      const custom = customFormula ? buildCustomRevolutionFunc(customFormula).func : null;
      const fn = custom ?? REVOLUTION_FUNCTIONS[Math.round(params.funcIdx)] ?? REVOLUTION_FUNCTIONS[0];
      const a = -2.0;
      const b = Math.max(-1.0, params.b);
      const phiLength = THREE.MathUtils.degToRad(Math.max(15, Math.min(360, params.sweepAngle)));

      // Build LatheGeometry around Y axis, then rotate so axis aligns with X axis
      const profilePts: THREE.Vector2[] = [];
      const steps = 48;
      profilePts.push(new THREE.Vector2(0.001, a));
      for (let i = 0; i <= steps; i++) {
        const x = a + (i / steps) * (b - a);
        profilePts.push(new THREE.Vector2(Math.max(0.02, fn.f(x)), x));
      }
      profilePts.push(new THREE.Vector2(0.001, b));

      const latheGeo = new THREE.LatheGeometry(profilePts, 48, 0, phiLength);
      const latheMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.42,
        metalness: 0.14,
        side: THREE.DoubleSide,
        transparent: phiLength < Math.PI * 1.99,
        opacity: phiLength < Math.PI * 1.99 ? 0.88 : 0.96,
      });
      const solid = new THREE.Mesh(latheGeo, latheMat);
      solid.rotation.z = -Math.PI / 2;
      solid.castShadow = true;
      solid.receiveShadow = true;
      root.add(solid);

      // Highlighted generating curve r(x) in brushed brass
      const curvePts: THREE.Vector3[] = [];
      for (let i = 0; i <= steps; i++) {
        const x = a + (i / steps) * (b - a);
        curvePts.push(new THREE.Vector3(x, 0, fn.f(x)));
      }
      root.add(makeTubeCurve(curvePts, '#D97706', 0.042));

      // Movable differential disk slice at x0
      const sliceX = Math.max(a + 0.05, Math.min(b - 0.05, params.sliceX));
      const r = fn.f(sliceX);
      const diskGeo = new THREE.CylinderGeometry(r, r, 0.08, 40);
      const diskMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.65,
        roughness: 0.3,
        metalness: 0.2,
      });
      const disk = new THREE.Mesh(diskGeo, diskMat);
      disk.rotation.z = -Math.PI / 2;
      disk.position.set(sliceX, 0, 0);
      root.add(disk);

      // Radius vector on disk
      root.add(
        makeVectorArrow(
          new THREE.Vector3(sliceX, 0, 0),
          new THREE.Vector3(sliceX, r, 0),
          '#DC2626',
          0.03,
          0.16,
          0.075,
          `r=${r.toFixed(1)}`,
        ),
      );
      break;
    }

    case 'c1-taylor': {
      root.add(makeCoordinateAxes(3.2, 'xy-2d', showGrid));
      const custom = customFormula ? buildCustomTaylorFunc(customFormula).func : null;
      const fn = custom ?? TAYLOR_FUNCTIONS[Math.round(params.funcIdx)] ?? TAYLOR_FUNCTIONS[0];
      const n = Math.round(params.degree);
      const x0 = params.x0;
      const samples = 110;
      const lo = -3.0;
      const hi = 3.0;

      const fPts: THREE.Vector3[] = [];
      const tPts: THREE.Vector3[] = [];
      const errPos: number[] = [];

      for (let i = 0; i <= samples; i++) {
        const x = lo + (i / samples) * (hi - lo);
        const fy = Math.max(-2.6, Math.min(2.6, fn.f(x)));
        const ty = Math.max(-2.6, Math.min(2.6, evalTaylor(fn, x, x0, n)));
        fPts.push(new THREE.Vector3(x, fy, 0));
        tPts.push(new THREE.Vector3(x, ty, 0.08));

        if (i < samples) {
          const xn = lo + ((i + 1) / samples) * (hi - lo);
          const fyn = Math.max(-2.6, Math.min(2.6, fn.f(xn)));
          const tyn = Math.max(-2.6, Math.min(2.6, evalTaylor(fn, xn, x0, n)));
          errPos.push(
            x, fy, -0.02, x, ty, -0.02, xn, fyn, -0.02,
            x, ty, -0.02, xn, tyn, -0.02, xn, fyn, -0.02,
          );
        }
      }

      if (params.showError > 0.5) {
        const errGeo = new THREE.BufferGeometry();
        errGeo.setAttribute('position', new THREE.Float32BufferAttribute(errPos, 3));
        errGeo.computeVertexNormals();
        root.add(
          new THREE.Mesh(
            errGeo,
            new THREE.MeshBasicMaterial({
              color: 0xdc2626,
              transparent: true,
              opacity: 0.16,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
      }

      root.add(makeTubeCurve(fPts, '#0F766E', 0.045));
      root.add(makeTubeCurve(tPts, '#D97706', 0.04));

      // Expansion center pin
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }),
      );
      center.position.set(x0, fn.f(x0), 0.04);
      root.add(center);
      break;
    }

    case 'c2-surface': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? SURFACES[Math.round(params.surfIdx)] ?? SURFACES[0];
      const range = 2.2;
      const { group: surfGroup } = makeSurfaceMesh(surf.f, range, 54, 0.92, true);
      root.add(surfGroup);

      const floorZ = -1.65;
      // Floor contour map projection
      const levelValues = [-1.0, -0.5, 0.0, 0.5, 1.0, 1.5];
      levelValues.forEach((lv) => {
        root.add(makeContourSegments(surf.f, lv, floorZ, range, 36, 0x64748b));
      });
      // Highlighted level k on floor AND on surface
      root.add(makeContourSegments(surf.f, params.levelK, floorZ + 0.02, range, 44, 0x059669));
      root.add(makeContourSegments(surf.f, params.levelK, params.levelK + 0.02, range, 44, 0xdc2626));

      if (params.showSlice > 0.5) {
        const sliceGeo = new THREE.PlaneGeometry(range * 2.05, range * 2.05);
        const slice = new THREE.Mesh(
          sliceGeo,
          new THREE.MeshStandardMaterial({
            color: 0x059669,
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        slice.rotation.x = -Math.PI / 2;
        slice.position.y = params.levelK;
        root.add(slice);
      }
      break;
    }

    case 'c2-gradient': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? SURFACES[Math.round(params.surfIdx)] ?? SURFACES[0];
      const range = 2.2;
      const { group: surfGroup } = makeSurfaceMesh(surf.f, range, 52, 0.85, true);
      root.add(surfGroup);

      const x0 = params.x0;
      const y0 = params.y0;
      const z0 = surf.f(x0, y0);
      const fx = surf.fx(x0, y0);
      const fy = surf.fy(x0, y0);
      const p0 = m2w(x0, y0, z0);

      // Point marker
      const pt = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }),
      );
      pt.position.copy(p0);
      root.add(pt);

      // Drop line to floor
      const floorZ = -1.2;
      const pFloor = m2w(x0, y0, floorZ);
      root.add(makeDashedLine([p0, pFloor], '#64748B'));

      // Partial trace curves through (x0, y0)
      const traceX: THREE.Vector3[] = [];
      const traceY: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const s = -range + (i / 40) * (2 * range);
        traceX.push(m2w(s, y0, surf.f(s, y0) + 0.02));
        traceY.push(m2w(x0, s, surf.f(x0, s) + 0.02));
      }
      root.add(makeSolidLine(traceX, 0xdc2626, 0.85));
      root.add(makeSolidLine(traceY, 0x059669, 0.85));

      // Tangent plane aligned with normal (-fx, -fy, 1)
      const nVec = m2wVec([-fx, -fy, 1]).normalize();
      const tGeo = new THREE.PlaneGeometry(1.75, 1.75);
      const tMesh = new THREE.Mesh(
        tGeo,
        new THREE.MeshStandardMaterial({
          color: 0x059669,
          transparent: true,
          opacity: 0.36,
          roughness: 0.25,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      tMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nVec);
      tMesh.position.copy(p0);
      root.add(tMesh);

      const tBorder = new THREE.LineSegments(
        new THREE.EdgesGeometry(tGeo),
        new THREE.LineBasicMaterial({ color: 0x047857 }),
      );
      tBorder.quaternion.copy(tMesh.quaternion);
      tBorder.position.copy(p0);
      root.add(tBorder);

      // Normal vector
      root.add(
        makeVectorArrow(p0, p0.clone().addScaledVector(nVec, 1.15), '#1D4ED8', 0.036, 0.2, 0.09, 'n'),
      );

      // Gradient vector on floor
      const gMag = Math.sqrt(fx * fx + fy * fy);
      if (gMag > 0.05) {
        const gScale = Math.min(1.6, gMag) / gMag;
        root.add(
          makeVectorArrow(
            pFloor,
            m2w(x0 + fx * gScale, y0 + fy * gScale, floorZ),
            '#DC2626',
            0.044,
            0.22,
            0.1,
            '∇f',
          ),
        );
      }

      // Unit direction vector u on floor
      const rad = THREE.MathUtils.degToRad(params.dirAngle);
      root.add(
        makeVectorArrow(
          pFloor,
          m2w(x0 + Math.cos(rad) * 1.1, y0 + Math.sin(rad) * 1.1, floorZ),
          '#D97706',
          0.035,
          0.18,
          0.085,
          'u',
        ),
      );
      break;
    }

    case 'c2-double-integral': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? INTEGRAL_SURFACES[Math.round(params.surfIdx)] ?? INTEGRAL_SURFACES[0];
      const range = 2.0;
      const n = Math.max(4, Math.round(params.gridN));
      const step = (2 * range) / n;

      // Semi-transparent upper surface
      const { group: surfGroup } = makeSurfaceMesh(surf.f, range, 44, params.surfaceOpacity, true);
      root.add(surfGroup);

      // Instanced Riemann columns
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const boxMat = new THREE.MeshStandardMaterial({
        roughness: 0.36,
        metalness: 0.1,
      });
      const inst = new THREE.InstancedMesh(boxGeo, boxMat, n * n);
      inst.castShadow = true;
      inst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();

      let idx = 0;
      for (let i = 0; i < n; i++) {
        const mx = -range + (i + 0.5) * step;
        for (let j = 0; j < n; j++) {
          const my = -range + (j + 0.5) * step;
          const h = Math.max(0.04, surf.f(mx, my));
          const pos = m2w(mx, my, h * 0.5);
          dummy.position.copy(pos);
          dummy.scale.set(step * 0.92, h, step * 0.92);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
          color.copy(heightColor(Math.min(1, h / 2.5)));
          inst.setColorAt(idx, color);
          idx++;
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
      break;
    }

    case 'c2-extrema': {
      root.add(makeCoordinateAxes(2.8, 'xyz-up', showGrid));
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? EXTREMA_SURFACES[Math.round(params.surfIdx)] ?? EXTREMA_SURFACES[0];
      const range = 2.0;
      const { group: surfGroup } = makeSurfaceMesh(surf.f, range, 54, 0.9, true);
      root.add(surfGroup);

      // Critical point pins
      surf.criticalPoints?.forEach((cp) => {
        const z = surf.f(cp.x, cp.y);
        const pos = m2w(cp.x, cp.y, z);
        const pinColor =
          cp.kind === 'min' ? 0x059669 : cp.kind === 'max' ? 0x1d4ed8 : 0xdc2626;
        const pinText =
          cp.kind === 'min' ? 'Cực tiểu' : cp.kind === 'max' ? 'Cực đại' : 'Yên ngựa';

        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 20, 20),
          new THREE.MeshStandardMaterial({ color: pinColor, roughness: 0.25, metalness: 0.25 }),
        );
        sphere.position.copy(pos);
        root.add(sphere);

        const stem = makeSolidLine([pos, pos.clone().add(new THREE.Vector3(0, 0.42, 0))], pinColor);
        root.add(stem);

        const lbl = makeTextSprite(
          pinText,
          cp.kind === 'min' ? '#047857' : cp.kind === 'max' ? '#1D4ED8' : '#DC2626',
          0.32,
        );
        lbl.position.copy(pos).add(new THREE.Vector3(0, 0.56, 0));
        root.add(lbl);
      });

      // Probe cursor
      const px = params.x0;
      const py = params.y0;
      const pz = surf.f(px, py);
      const probe = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.2, metalness: 0.4 }),
      );
      probe.position.copy(m2w(px, py, pz + 0.14));
      root.add(probe);
      break;
    }

    default: {
      const probScene = buildProbScene(moduleId, params, showGrid);
      if (probScene) return probScene;
      break;
    }
  }

  return root;
}
