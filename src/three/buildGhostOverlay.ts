import * as THREE from 'three';
import {
  buildCustomC1Func,
  buildCustomSurface,
  buildCustomTaylorFunc,
} from '../lib/formulaParser';
import {
  C1_FUNCTIONS,
  EXTREMA_SURFACES,
  LS_LINE_POINTS,
  LS_PARABOLA_POINTS,
  SURFACES,
  TAYLOR_FUNCTIONS,
  add3,
  cross3,
  det3,
  evalTaylor,
  fitLineLS,
  fitParabolaLS,
  formatNum,
  norm3,
  scale3,
  solveLeastSquaresPlane,
  sub3,
  type Mat3,
  type Vec3,
} from '../lib/mathEngine';
import type { ModuleId, ParamValues } from '../types/math';
import {
  binomialPmf,
  computeBayesBinary,
  fitOlsRegression,
  hypergeomPmf,
  RV1D_DISCRETE_PRESETS,
  rv1dDiscreteStats,
  studentTInvUpper,
  XSTK_RAIN_DATA,
} from '../lib/probMath';
import {
  m2w,
  m2wVec,
  makeContourSegments,
  makeTextSprite,
} from './helpers';

export interface GhostOverlayResult {
  group: THREE.Group;
  deltaSummary: string;
  trueValue?: string;
  wrongValue?: string;
}

const GHOST_FILL = 0xe11d48; // Coral rose (#E11D48)
const GHOST_EDGE = 0xbe123c;
const TRUE_ACCENT = 0x059669; // Emerald (#059669)
const TRUE_BLUE = 0x0284c7; // Sky blue (#0284C7)

function lerpMat3(a: Mat3, b: Mat3, t: number): Mat3 {
  return [0, 1, 2].map((r) =>
    [0, 1, 2].map((c) => a[r][c] + (b[r][c] - a[r][c]) * t) as [number, number, number],
  ) as Mat3;
}

function makeGhostParallelepiped(
  c1: Vec3,
  c2: Vec3,
  c3: Vec3,
  fillColor: number,
  edgeColor: number,
  fillOpacity: number,
  edgeOpacity: number,
  renderOrder = 6,
): THREE.Group {
  const group = new THREE.Group();
  const p = [
    m2w(0, 0, 0),
    m2w(...c1),
    m2w(...c2),
    m2w(...add3(c1, c2)),
    m2w(...c3),
    m2w(...add3(c1, c3)),
    m2w(...add3(c2, c3)),
    m2w(...add3(add3(c1, c2), c3)),
  ];

  const faceIdx = [
    0, 1, 3, 0, 3, 2,
    4, 6, 7, 4, 7, 5,
    0, 4, 5, 0, 5, 1,
    2, 3, 7, 2, 7, 6,
    0, 2, 6, 0, 6, 4,
    1, 5, 7, 1, 7, 3,
  ];
  const verts = new Float32Array(faceIdx.length * 3);
  for (let i = 0; i < faceIdx.length; i++) {
    const v = p[faceIdx[i]];
    verts[i * 3] = v.x;
    verts[i * 3 + 1] = v.y;
    verts[i * 3 + 2] = v.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();

  const fillMat = new THREE.MeshBasicMaterial({
    color: fillColor,
    transparent: true,
    opacity: fillOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, fillMat);
  mesh.renderOrder = renderOrder;
  group.add(mesh);

  const edgePairs = [
    [0, 1], [0, 2], [0, 4],
    [1, 3], [1, 5],
    [2, 3], [2, 6],
    [4, 5], [4, 6],
    [3, 7], [5, 7], [6, 7],
  ];
  const linePts: number[] = [];
  for (const [a, b] of edgePairs) {
    linePts.push(p[a].x, p[a].y, p[a].z, p[b].x, p[b].y, p[b].z);
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  const eMat = new THREE.LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: edgeOpacity,
    depthWrite: false,
  });
  const edges = new THREE.LineSegments(eGeo, eMat);
  edges.renderOrder = renderOrder + 1;
  group.add(edges);

  return group;
}

function makeGhostArrow(
  origin: THREE.Vector3,
  end: THREE.Vector3,
  colorHex: number,
  opacity: number,
  radius = 0.046,
  headLength = 0.25,
  headRadius = 0.115,
  label?: string,
  labelHex = '#BE123C',
): THREE.Group {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(end, origin);
  const len = dir.length();
  if (!Number.isFinite(len) || len < 0.03) return group;

  const actualHeadLen = Math.min(headLength, len * 0.42);
  const shaftLen = Math.max(0.01, len - actualHeadLen);
  const unit = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);

  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftLen, 14), mat);
  shaft.position.copy(origin).addScaledVector(unit, shaftLen * 0.5);
  shaft.quaternion.copy(quat);
  shaft.renderOrder = 10;
  group.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(headRadius, actualHeadLen, 18), mat.clone());
  head.position.copy(origin).addScaledVector(unit, shaftLen + actualHeadLen * 0.5);
  head.quaternion.copy(quat);
  head.renderOrder = 10;
  group.add(head);

  if (label) {
    const sprite = makeTextSprite(label, labelHex, 0.34);
    sprite.position.copy(end).addScaledVector(unit, 0.28);
    group.add(sprite);
  }
  return group;
}

function makeGhostDashedLine(
  points: THREE.Vector3[],
  colorHex: number,
  opacity: number,
  dashSize = 0.12,
  gapSize = 0.07,
  renderOrder = 11,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize,
    gapSize,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  line.renderOrder = renderOrder;
  return line;
}

function makeGhostSolidLine(
  points: THREE.Vector3[],
  colorHex: number,
  opacity: number,
  renderOrder = 11,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const line = new THREE.Line(geo, mat);
  line.renderOrder = renderOrder;
  return line;
}

function makeGhostTube(
  points: THREE.Vector3[],
  colorHex: number,
  radius: number,
  opacity: number,
  renderOrder = 9,
): THREE.Mesh {
  const validPts: THREE.Vector3[] = [];
  for (const pt of points) {
    if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)) {
      if (validPts.length === 0 || pt.distanceToSquared(validPts[validPts.length - 1]) > 1e-8) {
        validPts.push(pt);
      }
    }
  }
  if (validPts.length < 2) return new THREE.Mesh();
  const curve = new THREE.CatmullRomCurve3(validPts);
  const geo = new THREE.TubeGeometry(curve, Math.max(24, validPts.length * 2), radius, 10, false);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = renderOrder;
  return mesh;
}

function buildSurfaceOverlay(
  fn: (x: number, y: number) => number,
  cx: number,
  cy: number,
  halfSpan: number,
  segments: number,
  fillColor: number,
  edgeColor: number,
  fillOpacity: number,
  edgeOpacity: number,
  renderOrder = 6,
): THREE.Group {
  const group = new THREE.Group();
  const verts = (segments + 1) * (segments + 1);
  const positions = new Float32Array(verts * 3);
  let ptr = 0;

  for (let i = 0; i <= segments; i++) {
    const x = cx - halfSpan + (i / segments) * (2 * halfSpan);
    for (let j = 0; j <= segments; j++) {
      const y = cy - halfSpan + (j / segments) * (2 * halfSpan);
      const rawZ = fn(x, y);
      const z = Number.isFinite(rawZ) ? Math.max(-2.7, Math.min(2.9, rawZ)) : 0;
      const wp = m2w(x, y, z);
      positions[ptr * 3] = wp.x;
      positions[ptr * 3 + 1] = wp.y;
      positions[ptr * 3 + 2] = wp.z;
      ptr++;
    }
  }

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

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const fillMat = new THREE.MeshBasicMaterial({
    color: fillColor,
    transparent: true,
    opacity: fillOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, fillMat);
  mesh.renderOrder = renderOrder;
  group.add(mesh);

  // Clean wireframe lattice lines (sparse for crisp visual legibility)
  const lineMat = new THREE.LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: edgeOpacity,
    depthWrite: false,
  });
  const stepLines = 6;
  for (let k = 0; k <= stepLines; k++) {
    const x = cx - halfSpan + (k / stepLines) * (2 * halfSpan);
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= segments; j++) {
      const y = cy - halfSpan + (j / segments) * (2 * halfSpan);
      const rawZ = fn(x, y);
      const z = Number.isFinite(rawZ) ? Math.max(-2.7, Math.min(2.9, rawZ)) + 0.012 : 0;
      pts.push(m2w(x, y, z));
    }
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    ln.renderOrder = renderOrder + 1;
    group.add(ln);
  }
  for (let k = 0; k <= stepLines; k++) {
    const y = cy - halfSpan + (k / stepLines) * (2 * halfSpan);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const x = cx - halfSpan + (i / segments) * (2 * halfSpan);
      const rawZ = fn(x, y);
      const z = Number.isFinite(rawZ) ? Math.max(-2.7, Math.min(2.9, rawZ)) + 0.012 : 0;
      pts.push(m2w(x, y, z));
    }
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    ln.renderOrder = renderOrder + 1;
    group.add(ln);
  }

  return group;
}

/**
 * Builds an independent Misconception Ghost 3D overlay group comparing
 * the student's wrong intuition (coral red translucent) vs true math.
 */
export function buildGhostOverlay(
  moduleId: ModuleId,
  params: ParamValues,
  customFormula: string | undefined,
  ghostId: string | null | undefined,
  ghostOpacity = 0.85,
): GhostOverlayResult | null {
  if (!ghostId) return null;
  const gOp = Math.max(0.15, Math.min(1, Number.isFinite(ghostOpacity) ? ghostOpacity : 0.85));
  const fillAlpha = 0.28 * gOp;
  const edgeAlpha = 0.78 * gOp;

  try {
    const group = new THREE.Group();

    switch (moduleId) {
      // ==================== 1.2 Ma trận & Định thức ====================
      case 'la-transform': {
        const t = Math.max(0, Math.min(1, Number.isFinite(params.t) ? params.t : 1));
        const targetA: Mat3 = [
          [params.a11 ?? 1, params.a12 ?? 0, params.a13 ?? 0],
          [params.a21 ?? 0, params.a22 ?? 1, params.a23 ?? 0],
          [params.a31 ?? 0, params.a32 ?? 0, params.a33 ?? 1],
        ];
        const I: Mat3 = [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ];
        const M = lerpMat3(I, targetA, t);
        const c1: Vec3 = [M[0][0], M[1][0], M[2][0]];
        const c2: Vec3 = [M[0][1], M[1][1], M[2][1]];
        const c3: Vec3 = [M[0][2], M[1][2], M[2][2]];
        const baseDet = Math.abs(det3(M));

        if (ghostId === 'det-linear-trap') {
          const k = 2;
          const wrongScale = Math.cbrt(k); // V = k * |det(M)| = 2×
          const trueScale = k; // V = k^3 * |det(M)| = 8×

          // Coral red ghost: only scaled by 2^(1/3) per axis (volume = 2×)
          group.add(
            makeGhostParallelepiped(
              scale3(c1, wrongScale),
              scale3(c2, wrongScale),
              scale3(c3, wrongScale),
              GHOST_FILL,
              GHOST_EDGE,
              fillAlpha * 1.15,
              edgeAlpha,
              7,
            ),
          );

          // True 2A outer shell: scaled by 2 per axis (volume = 8×)
          group.add(
            makeGhostParallelepiped(
              scale3(c1, trueScale),
              scale3(c2, trueScale),
              scale3(c3, trueScale),
              TRUE_BLUE,
              TRUE_BLUE,
              0.08 * gOp,
              0.92 * gOp,
              5,
            ),
          );

          // Diagonal comparison labels on outer corners
          const ghostCorner = m2wVec(scale3(add3(add3(c1, c2), c3), wrongScale));
          const trueCorner = m2wVec(scale3(add3(add3(c1, c2), c3), trueScale));
          group.add(makeGhostDashedLine([ghostCorner, trueCorner], GHOST_EDGE, edgeAlpha, 0.1, 0.06, 12));

          const gLbl = makeTextSprite(`Bóng ma 2×`, '#BE123C', 0.34);
          gLbl.position.copy(ghostCorner).add(new THREE.Vector3(0, 0.24, 0));
          group.add(gLbl);

          const tLbl = makeTextSprite(`Thật 2A = 8×`, '#0369A1', 0.36);
          tLbl.position.copy(trueCorner).add(new THREE.Vector3(0, 0.28, 0));
          group.add(tLbl);

          const wrongV = k * baseDet;
          const trueV = k * k * k * baseDet;
          return {
            group,
            wrongValue: `2·|A| = ${formatNum(wrongV)} (2×)`,
            trueValue: `8·|A| = ${formatNum(trueV)} (8×)`,
            deltaSummary: `Bóng ma = 2× | Thực tế = 8× (lệch 4×)`,
          };
        }

        if (ghostId === 'det-zero-rotate') {
          // Rigid rotated unit cube (keeps full volume = 1.0)
          const ang = 0.55;
          const cs = Math.cos(ang);
          const sn = Math.sin(ang);
          const r1: Vec3 = [cs, 0.22, -sn * 0.7];
          const r2: Vec3 = [-0.2, 0.98, 0.18];
          const r3: Vec3 = [sn * 0.7, -0.08, cs];

          group.add(
            makeGhostParallelepiped(r1, r2, r3, GHOST_FILL, GHOST_EDGE, fillAlpha * 1.1, edgeAlpha, 7),
          );

          const topCorner = m2wVec(add3(add3(r1, r2), r3));
          const lbl = makeTextSprite('Nghĩ vẫn là khối 3D (V=1)', '#BE123C', 0.32);
          lbl.position.copy(topCorner).add(new THREE.Vector3(0, 0.25, 0));
          group.add(lbl);

          const volLoss = Math.max(0, 1 - baseDet);
          const pct = Math.round(volLoss * 100);
          return {
            group,
            wrongValue: 'V = 1.00 (giữ thể tích)',
            trueValue: `V = ${formatNum(baseDet)}${baseDet < 0.08 ? ' (ép phẳng)' : ''}`,
            deltaSummary:
              baseDet < 0.08
                ? 'Mất 100% thể tích — bị ép phẳng'
                : `Giảm ${formatNum(volLoss)} (${pct}%) so với khối đơn vị`,
          };
        }
        return null;
      }

      // ==================== 1.5 Bình phương tối thiểu ====================
      case 'la-least-squares': {
        const mode = Math.round(params.lsMode ?? 0);
        if (mode === 0) {
          const a1: Vec3 = [1.0, 2.0, 0.0];
          const a2: Vec3 = [0.0, -1.0, 3.0];
          const b: Vec3 = [params.bx ?? -2, params.by ?? 0, params.bz ?? -2];
          const res = solveLeastSquaresPlane(a1, a2, b);

          // Construct a clearly wrong point p_wrong inside C(A) by shifting coefficients (xHat)
          const wrongX1 = res.xHat[0] + 0.9;
          const wrongX2 = res.xHat[1] - 0.65;
          const pWrong: Vec3 = add3(scale3(a1, wrongX1), scale3(a2, wrongX2));
          const eWrong: Vec3 = sub3(b, pWrong);
          const errWrong = norm3(eWrong);
          const errTrue = res.errorNorm;

          const O = new THREE.Vector3(0, 0, 0);
          const bW = m2wVec(b);
          const pTrueW = m2wVec(res.p);
          const pWrongW = m2wVec(pWrong);

          // Ghost point & shadow arrow p_wrong
          const wrongDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.115, 18, 18),
            new THREE.MeshBasicMaterial({
              color: GHOST_FILL,
              transparent: true,
              opacity: edgeAlpha,
              depthWrite: false,
            }),
          );
          wrongDot.position.copy(pWrongW);
          wrongDot.renderOrder = 12;
          group.add(wrongDot);

          group.add(makeGhostArrow(O, pWrongW, GHOST_FILL, 0.55 * gOp, 0.036, 0.2, 0.09, 'p_sai'));

          // Oblique red error e_wrong from p_wrong to b
          group.add(makeGhostDashedLine([pWrongW, bW], GHOST_EDGE, edgeAlpha, 0.12, 0.07, 13));
          group.add(makeGhostTube([pWrongW, bW], GHOST_FILL, 0.022, 0.42 * gOp, 9));

          // Triangle leg inside plane C(A) showing Pythagoras: e_sai² = e² + d²
          group.add(makeGhostDashedLine([pTrueW, pWrongW], GHOST_FILL, 0.65 * gOp, 0.08, 0.06, 10));

          // Emphasize true orthogonal segment in bright emerald
          group.add(makeGhostTube([pTrueW, bW], TRUE_ACCENT, 0.028, 0.72 * gOp, 10));

          const midWrong = pWrongW.clone().add(bW).multiplyScalar(0.5);
          const wLbl = makeTextSprite(`e_sai = ${formatNum(errWrong)}`, '#BE123C', 0.32);
          wLbl.position.copy(midWrong).add(new THREE.Vector3(0.24, 0.18, 0));
          group.add(wLbl);

          const pctMore = errTrue > 0.04 ? Math.round(((errWrong - errTrue) / errTrue) * 100) : null;
          return {
            group,
            wrongValue: `||e_sai|| = ${formatNum(errWrong)}`,
            trueValue: `||e_đúng|| = ${formatNum(errTrue)}`,
            deltaSummary:
              pctMore !== null
                ? `Dài hơn +${pctMore}% (+${formatNum(errWrong - errTrue)})`
                : `Lệch +${formatNum(errWrong - errTrue)} so với 0`,
          };
        }

        // Mode 1 / 2: show a visibly tilted wrong regression curve so Ghost Mode still works gracefully
        if (mode === 1) {
          const fit = fitLineLS(LS_LINE_POINTS);
          const wC = fit.C + 0.9;
          const wD = fit.D - 0.85;
          const sseWrong = LS_LINE_POINTS.reduce(
            (acc, [t, y]) => acc + (y - (wC + wD * t)) ** 2,
            0,
          );
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 24; i++) {
            const t = -1.6 + (i / 24) * 4.2;
            pts.push(new THREE.Vector3(t, (wC + wD * t) * 0.3, 0.06));
          }
          group.add(makeGhostTube(pts, GHOST_FILL, 0.03, edgeAlpha * 0.85, 9));
          const pct = fit.sse > 0.05 ? Math.round(((sseWrong - fit.sse) / fit.sse) * 100) : 0;
          return {
            group,
            wrongValue: `SSE_sai = ${formatNum(sseWrong)}`,
            trueValue: `SSE_min = ${formatNum(fit.sse)}`,
            deltaSummary: `Sai số tăng +${pct}%`,
          };
        }

        const pFit = fitParabolaLS(LS_PARABOLA_POINTS);
        const wC = pFit.C + 0.7;
        const wD = pFit.D - 0.5;
        const wE = pFit.E * 0.55;
        const sseWrong = LS_PARABOLA_POINTS.reduce(
          (acc, [t, y]) => acc + (y - (wC + wD * t + wE * t * t)) ** 2,
          0,
        );
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 32; i++) {
          const t = -1.4 + (i / 32) * 3.8;
          pts.push(new THREE.Vector3(t, (wC + wD * t + wE * t * t) * 0.3, 0.06));
        }
        group.add(makeGhostTube(pts, GHOST_FILL, 0.03, edgeAlpha * 0.85, 9));
        const pct = pFit.sse > 0.05 ? Math.round(((sseWrong - pFit.sse) / pFit.sse) * 100) : 0;
        return {
          group,
          wrongValue: `SSE_sai = ${formatNum(sseWrong)}`,
          trueValue: `SSE_min = ${formatNum(pFit.sse)}`,
          deltaSummary: `Sai số tăng +${pct}%`,
        };
      }

      // ==================== 2.1 Đạo hàm & Tiếp tuyến ====================
      case 'c1-derivative': {
        const custom = customFormula ? buildCustomC1Func(customFormula, [-2.8, 2.8], 3.0).func : null;
        const funcIdx = Number.isFinite(params.funcIdx) ? Math.round(params.funcIdx) : 0;
        const fn = custom ?? C1_FUNCTIONS[funcIdx] ?? C1_FUNCTIONS[0];
        const [lo, hi] = fn.domain;
        const clampY = (val: number) => (Number.isFinite(val) ? Math.max(-4.5, Math.min(4.5, val)) : 0);

        const rawX0 = Number.isFinite(params.x0) ? params.x0 : 0.9;
        const rawH = Number.isFinite(params.h) ? Math.max(0.02, params.h) : 1.0;
        const x0 = Math.max(lo, Math.min(hi - 0.12, rawX0));
        const y0 = clampY(fn.f(x0));
        const trueSlopeRaw = fn.df(x0);
        const trueSlope = Number.isFinite(trueSlopeRaw) ? Math.max(-18, Math.min(18, trueSlopeRaw)) : 0;

        // Ensure secant step stays inside domain
        const x1 = Math.min(hi, x0 + rawH);
        const dx = Math.max(0.02, x1 - x0);
        const y1 = clampY(fn.f(x1));
        const secSlopeRaw = (y1 - y0) / dx;
        const secSlope = Number.isFinite(secSlopeRaw) ? Math.max(-18, Math.min(18, secSlopeRaw)) : trueSlope;

        const thetaTrue = Math.atan(trueSlope);
        const thetaSec = Math.atan(secSlope);
        const angleDeg = Math.abs((thetaSec - thetaTrue) * (180 / Math.PI));

        // Translucent coral rise/run Δx, Δy right triangle
        const triGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x0, y0, 0.05),
          new THREE.Vector3(x1, y0, 0.05),
          new THREE.Vector3(x1, y1, 0.05),
        ]);
        triGeo.computeVertexNormals();
        const triMesh = new THREE.Mesh(
          triGeo,
          new THREE.MeshBasicMaterial({
            color: GHOST_FILL,
            transparent: true,
            opacity: fillAlpha * 1.1,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        triMesh.renderOrder = 7;
        group.add(triMesh);

        // Bold ghost secant overlay
        const sExt = Math.min(0.95, 2.0 / Math.max(1, Math.abs(secSlope)));
        group.add(
          makeGhostTube(
            [
              new THREE.Vector3(x0 - sExt, y0 - secSlope * sExt, 0.09),
              new THREE.Vector3(x1 + sExt, y1 + secSlope * sExt, 0.09),
            ],
            GHOST_FILL,
            0.036,
            0.88 * gOp,
            10,
          ),
        );

        // Crisp true tangent overlay in emerald so contrast is unmistakable
        const tSpan = Math.min(1.65, 2.8 / Math.max(1, Math.abs(trueSlope)));
        group.add(
          makeGhostTube(
            [
              new THREE.Vector3(x0 - tSpan, y0 - trueSlope * tSpan, 0.06),
              new THREE.Vector3(x0 + tSpan, y0 + trueSlope * tSpan, 0.06),
            ],
            TRUE_ACCENT,
            0.032,
            0.78 * gOp,
            9,
          ),
        );

        // Dashed triangle legs + labels Δx, Δy
        group.add(
          makeGhostDashedLine(
            [new THREE.Vector3(x0, y0, 0.08), new THREE.Vector3(x1, y0, 0.08), new THREE.Vector3(x1, y1, 0.08)],
            GHOST_EDGE,
            edgeAlpha,
            0.09,
            0.05,
            11,
          ),
        );
        const dxLbl = makeTextSprite(`Δx=${formatNum(dx)}`, '#BE123C', 0.28);
        dxLbl.position.set((x0 + x1) * 0.5, y0 - 0.22, 0.12);
        group.add(dxLbl);

        const dyLbl = makeTextSprite(`Δy=${formatNum(y1 - y0)}`, '#BE123C', 0.28);
        dyLbl.position.set(x1 + 0.34, (y0 + y1) * 0.5, 0.12);
        group.add(dyLbl);

        // Angle arc cue at (x0, y0)
        if (angleDeg > 1.2) {
          const rArc = Math.min(0.65, Math.max(0.35, dx * 0.5));
          const arcPts: THREE.Vector3[] = [];
          for (let i = 0; i <= 18; i++) {
            const ang = thetaTrue + (i / 18) * (thetaSec - thetaTrue);
            arcPts.push(new THREE.Vector3(x0 + Math.cos(ang) * rArc, y0 + Math.sin(ang) * rArc, 0.12));
          }
          group.add(makeGhostSolidLine(arcPts, GHOST_EDGE, 0.92 * gOp, 13));
          const midAng = (thetaTrue + thetaSec) * 0.5;
          const aLbl = makeTextSprite(`${formatNum(angleDeg, 1)}°`, '#BE123C', 0.29);
          aLbl.position.set(x0 + Math.cos(midAng) * (rArc + 0.26), y0 + Math.sin(midAng) * (rArc + 0.22), 0.14);
          group.add(aLbl);
        }

        // Endpoint marker at x0 + h
        const endDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 16, 16),
          new THREE.MeshBasicMaterial({
            color: GHOST_FILL,
            transparent: true,
            opacity: edgeAlpha,
            depthWrite: false,
          }),
        );
        endDot.position.set(x1, y1, 0.1);
        endDot.renderOrder = 12;
        group.add(endDot);

        return {
          group,
          wrongValue: `m_cát = ${formatNum(secSlope)}`,
          trueValue: `f′(x₀) = ${formatNum(trueSlope)}`,
          deltaSummary: `Góc lệch ${formatNum(angleDeg, 1)}°`,
        };
      }

      // ==================== 2.4 Chuỗi Taylor ====================
      case 'c1-taylor': {
        const custom = customFormula ? buildCustomTaylorFunc(customFormula).func : null;
        const funcIdx = Number.isFinite(params.funcIdx) ? Math.round(params.funcIdx) : 0;
        const fn = custom ?? TAYLOR_FUNCTIONS[funcIdx] ?? TAYLOR_FUNCTIONS[0];
        const n = Math.max(0, Math.round(Number.isFinite(params.degree) ? params.degree : 3));
        const x0 = Number.isFinite(params.x0) ? params.x0 : 0;

        const lo = -3.0;
        const hi = 3.0;
        const barCount = 24;
        let maxErrNear = 0;
        let maxErrAll = 0;
        let maxErrX = lo;
        let maxErrFy = 0;
        let maxErrTy = 0;

        const clampY = (v: number) => (Number.isFinite(v) ? Math.max(-2.6, Math.min(2.6, v)) : 0);

        // Dense error ribbon
        const segs = 90;
        const ribbonVerts: number[] = [];
        for (let i = 0; i < segs; i++) {
          const xA = lo + (i / segs) * (hi - lo);
          const xB = lo + ((i + 1) / segs) * (hi - lo);
          const fA = clampY(fn.f(xA));
          const tA = clampY(evalTaylor(fn, xA, x0, n));
          const fB = clampY(fn.f(xB));
          const tB = clampY(evalTaylor(fn, xB, x0, n));
          ribbonVerts.push(
            xA, fA, 0.03, xA, tA, 0.03, xB, fB, 0.03,
            xA, tA, 0.03, xB, tB, 0.03, xB, fB, 0.03,
          );
          const rawErr = Math.abs(fn.f(xA) - evalTaylor(fn, xA, x0, n));
          if (Number.isFinite(rawErr)) {
            if (Math.abs(xA - x0) <= 0.65 && rawErr > maxErrNear) maxErrNear = rawErr;
            if (rawErr > maxErrAll) {
              maxErrAll = rawErr;
              maxErrX = xA;
              maxErrFy = fA;
              maxErrTy = tA;
            }
          }
        }
        const rGeo = new THREE.BufferGeometry();
        rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVerts, 3));
        const rMesh = new THREE.Mesh(
          rGeo,
          new THREE.MeshBasicMaterial({
            color: GHOST_FILL,
            transparent: true,
            opacity: fillAlpha * 1.15,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        rMesh.renderOrder = 6;
        group.add(rMesh);

        // Dramatic vertical coral error bars growing away from x0
        for (let i = 0; i <= barCount; i++) {
          const x = lo + (i / barCount) * (hi - lo);
          const fy = clampY(fn.f(x));
          const ty = clampY(evalTaylor(fn, x, x0, n));
          const h = Math.abs(fy - ty);
          if (h < 0.04) continue;
          const barW = 0.045;
          const barGeo = new THREE.BoxGeometry(barW, h, 0.04);
          const barMat = new THREE.MeshBasicMaterial({
            color: GHOST_FILL,
            transparent: true,
            opacity: Math.min(0.88, (0.28 + h * 0.25) * gOp),
            depthWrite: false,
          });
          const bar = new THREE.Mesh(barGeo, barMat);
          bar.position.set(x, (fy + ty) * 0.5, 0.05);
          bar.renderOrder = 8;
          group.add(bar);
        }

        // Green reliability window near x0
        const bandLo = Math.max(lo, x0 - 0.65);
        const bandHi = Math.min(hi, x0 + 0.65);
        const bandGeo = new THREE.PlaneGeometry(bandHi - bandLo, 5.2);
        const bandMesh = new THREE.Mesh(
          bandGeo,
          new THREE.MeshBasicMaterial({
            color: TRUE_ACCENT,
            transparent: true,
            opacity: 0.08 * gOp,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        bandMesh.position.set((bandLo + bandHi) * 0.5, 0, -0.05);
        bandMesh.renderOrder = 4;
        group.add(bandMesh);

        const maxLbl = makeTextSprite(`Sai số max ≈ ${formatNum(Math.min(maxErrAll, 99.9))}`, '#BE123C', 0.3);
        maxLbl.position.set(
          Math.max(-2.1, Math.min(2.1, maxErrX)),
          Math.max(-2.1, Math.min(2.3, (maxErrFy + maxErrTy) * 0.5 + 0.35)),
          0.14,
        );
        group.add(maxLbl);

        return {
          group,
          wrongValue: `Ngoài biên: ${formatNum(Math.min(maxErrAll, 99.9))}`,
          trueValue: `Gần x₀: ${formatNum(maxErrNear)}`,
          deltaSummary: `Sai số cực đại ${formatNum(Math.min(maxErrAll, 99.9))}`,
        };
      }

      // ==================== 3.2 Gradient & Tiếp diện ====================
      case 'c2-gradient': {
        const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
        const surfIdx = Number.isFinite(params.surfIdx) ? Math.round(params.surfIdx) : 3;
        const surf = custom ?? SURFACES[surfIdx] ?? SURFACES[0];
        const x0 = Number.isFinite(params.x0) ? params.x0 : 0.9;
        const y0 = Number.isFinite(params.y0) ? params.y0 : 0.6;
        const z0 = Number.isFinite(surf.f(x0, y0)) ? surf.f(x0, y0) : 0;
        const fx = Number.isFinite(surf.fx(x0, y0)) ? surf.fx(x0, y0) : 0;
        const fy = Number.isFinite(surf.fy(x0, y0)) ? surf.fy(x0, y0) : 0;
        const gMag = Math.sqrt(fx * fx + fy * fy);

        const floorZ = -1.2;
        const pFloor = m2w(x0, y0, floorZ);
        const pSurf = m2w(x0, y0, z0 + 0.03);

        // Highlight the level curve f(x, y) = z0 on the floor plane
        const floorContour = makeContourSegments(surf.f, z0, floorZ + 0.02, 2.2, 42, GHOST_FILL);
        (floorContour.material as THREE.LineBasicMaterial).transparent = true;
        (floorContour.material as THREE.LineBasicMaterial).opacity = edgeAlpha;
        (floorContour.material as THREE.LineBasicMaterial).depthWrite = false;
        floorContour.renderOrder = 8;
        group.add(floorContour);

        if (gMag < 0.05) {
          const lbl = makeTextSprite('Tại đây ∇f ≈ 0', '#BE123C', 0.34);
          lbl.position.copy(pFloor).add(new THREE.Vector3(0, 0.3, 0));
          group.add(lbl);
          return {
            group,
            wrongValue: 'D_u f = 0.00',
            trueValue: '||∇f|| ≈ 0.00',
            deltaSummary: 'Điểm tới hạn (∇f ≈ 0)',
          };
        }

        const gLen = Math.min(1.6, gMag);
        const gx = fx / gMag;
        const gy = fy / gMag;
        // Tangent to level curve: perpendicular to gradient (-gy, gx)
        const tx = -gy;
        const ty = gx;

        // Ghost WRONG arrow: tangent along the level curve
        const tEndFloor = m2w(x0 + tx * gLen, y0 + ty * gLen, floorZ + 0.02);
        group.add(
          makeGhostArrow(
            pFloor,
            tEndFloor,
            GHOST_FILL,
            0.88 * gOp,
            0.048,
            0.23,
            0.108,
            'v_sai (dọc mức)',
            '#BE123C',
          ),
        );

        // True gradient reinforcement arrow in emerald/blue for contrast
        const gEndFloor = m2w(x0 + gx * gLen, y0 + gy * gLen, floorZ + 0.02);
        group.add(
          makeGhostArrow(
            pFloor,
            gEndFloor,
            TRUE_ACCENT,
            0.86 * gOp,
            0.044,
            0.22,
            0.1,
            '∇f (90°)',
            '#047857',
          ),
        );

        // Also show the wrong tangent arrow lifted right onto the surface at p0
        const tEndSurf = m2w(x0 + tx * 0.9, y0 + ty * 0.9, z0 + 0.03);
        group.add(makeGhostArrow(pSurf, tEndSurf, GHOST_FILL, 0.65 * gOp, 0.03, 0.16, 0.075));

        // Crisp 90° right-angle corner square + arc between ∇f and v_sai on floor
        const rSq = 0.34;
        const c1 = m2w(x0 + gx * rSq, y0 + gy * rSq, floorZ + 0.03);
        const c2 = m2w(x0 + (gx + tx) * rSq, y0 + (gy + ty) * rSq, floorZ + 0.03);
        const c3 = m2w(x0 + tx * rSq, y0 + ty * rSq, floorZ + 0.03);
        group.add(makeGhostSolidLine([c1, c2, c3], 0x0f172a, 0.85 * gOp, 13));

        const sqGeo = new THREE.BufferGeometry().setFromPoints([pFloor, c1, c2, pFloor, c2, c3]);
        const sqMesh = new THREE.Mesh(
          sqGeo,
          new THREE.MeshBasicMaterial({
            color: GHOST_FILL,
            transparent: true,
            opacity: fillAlpha * 0.95,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        sqMesh.renderOrder = 7;
        group.add(sqMesh);

        const degLbl = makeTextSprite('90°', '#0F172A', 0.3);
        degLbl.position.copy(m2w(x0 + (gx + tx) * 0.56, y0 + (gy + ty) * 0.56, floorZ + 0.12));
        group.add(degLbl);

        return {
          group,
          wrongValue: 'D_v f = 0.00 (đi ngang)',
          trueValue: `||∇f|| = ${formatNum(gMag)}`,
          deltaSummary: 'Góc lệch 90° (vuông góc)',
        };
      }

      // ==================== 3.4 Cực trị & Hessian ====================
      case 'c2-extrema': {
        const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
        const surfIdx = Number.isFinite(params.surfIdx) ? Math.round(params.surfIdx) : 0;
        const surf = custom ?? EXTREMA_SURFACES[surfIdx] ?? EXTREMA_SURFACES[0];

        // Choose center: snap to nearest saddle critical point if available, else current probe
        let cx = Number.isFinite(params.x0) ? params.x0 : 1.0;
        let cy = Number.isFinite(params.y0) ? params.y0 : -1.0;
        const saddles = surf.criticalPoints?.filter((cp) => cp.kind === 'saddle') ?? [];
        if (saddles.length > 0) {
          let best = saddles[0];
          let bestD = Infinity;
          for (const cp of saddles) {
            const d = (cp.x - cx) ** 2 + (cp.y - cy) ** 2;
            if (d < bestD) {
              bestD = d;
              best = cp;
            }
          }
          cx = best.x;
          cy = best.y;
        }
        const cz = Number.isFinite(surf.f(cx, cy)) ? surf.f(cx, cy) : 0;

        // Estimate curvature along x and y by finite differences
        const eps = 0.08;
        const fxx = (surf.f(cx + eps, cy) - 2 * cz + surf.f(cx - eps, cy)) / (eps * eps);
        const fyy = (surf.f(cx, cy + eps) - 2 * cz + surf.f(cx, cy - eps)) / (eps * eps);
        const fxy =
          (surf.f(cx + eps, cy + eps) -
            surf.f(cx + eps, cy - eps) -
            surf.f(cx - eps, cy + eps) +
            surf.f(cx - eps, cy - eps)) /
          (4 * eps * eps);

        // Find principal curvature directions via 2x2 symmetric eigen
        const avg = (fxx + fyy) * 0.5;
        const diff = (fxx - fyy) * 0.5;
        const rad = Math.sqrt(diff * diff + fxy * fxy);
        const lam1 = avg + rad; // largest (most positive -> curves UP)
        const lam2 = avg - rad; // smallest (most negative -> curves DOWN)

        const theta = Math.abs(fxy) > 1e-4 ? 0.5 * Math.atan2(2 * fxy, fxx - fyy) : fxx >= fyy ? 0 : Math.PI / 2;
        const upDir: [number, number] = [Math.cos(theta), Math.sin(theta)];
        const dnDir: [number, number] = [-Math.sin(theta), Math.cos(theta)];

        const kUp = Math.max(0.55, Math.abs(lam1) * 0.55);
        const halfSpan = 0.95;

        // Ghost FALSE paraboloid bowl curving UP ("tưởng là cực tiểu")
        const ghostBowl = (x: number, y: number) => {
          const dx = x - cx;
          const dy = y - cy;
          return cz + kUp * (dx * dx + dy * dy);
        };
        group.add(
          buildSurfaceOverlay(
            ghostBowl,
            cx,
            cy,
            halfSpan,
            24,
            GHOST_FILL,
            GHOST_EDGE,
            fillAlpha * 1.12,
            edgeAlpha,
            7,
          ),
        );

        // True principal slice curving UP (emerald)
        const upPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 28; i++) {
          const s = -halfSpan + (i / 28) * (2 * halfSpan);
          const x = cx + upDir[0] * s;
          const y = cy + upDir[1] * s;
          const z = Number.isFinite(surf.f(x, y)) ? surf.f(x, y) + 0.04 : cz;
          upPts.push(m2w(x, y, z));
        }
        group.add(makeGhostTube(upPts, TRUE_ACCENT, 0.042, 0.92 * gOp, 11));

        // True principal slice curving DOWN (vivid dark rose — exposes the saddle!)
        const dnPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 28; i++) {
          const s = -halfSpan + (i / 28) * (2 * halfSpan);
          const x = cx + dnDir[0] * s;
          const y = cy + dnDir[1] * s;
          const z = Number.isFinite(surf.f(x, y)) ? surf.f(x, y) + 0.04 : cz;
          dnPts.push(m2w(x, y, z));
        }
        group.add(makeGhostTube(dnPts, 0x9f1239, 0.046, 0.95 * gOp, 11));

        // Vertical gap cue at edge of downward slice
        const sTip = halfSpan * 0.9;
        const xTip = cx + dnDir[0] * sTip;
        const yTip = cy + dnDir[1] * sTip;
        const zGhostTip = ghostBowl(xTip, yTip);
        const zTrueTip = Number.isFinite(surf.f(xTip, yTip)) ? surf.f(xTip, yTip) : cz;
        const gap = Math.abs(zGhostTip - zTrueTip);
        group.add(
          makeGhostDashedLine(
            [m2w(xTip, yTip, zTrueTip), m2w(xTip, yTip, zGhostTip)],
            GHOST_EDGE,
            0.95 * gOp,
            0.09,
            0.05,
            13,
          ),
        );

        const gLbl = makeTextSprite('Chảo giả (tưởng min)', '#BE123C', 0.31);
        gLbl.position.copy(m2w(cx, cy, cz + 0.95));
        group.add(gLbl);

        const dnLbl = makeTextSprite('Hướng tụt xuống ↓', '#9F1239', 0.28);
        dnLbl.position.copy(m2w(xTip, yTip, zTrueTip - 0.16));
        group.add(dnLbl);

        const D = fxx * fyy - fxy * fxy;
        return {
          group,
          wrongValue: `Tưởng min (λ > 0)`,
          trueValue: `D = ${formatNum(D)} (${D < -0.02 ? 'yên ngựa' : lam2 < 0 ? 'cực đại' : 'cực tiểu'})`,
          deltaSummary: `Lệch z = ${formatNum(gap)} tại rìa`,
        };
      }

      case 'prob-events': {
        const pA = params.pA ?? 0.67;
        const pB = params.pB ?? 0.8;
        const pAB = Math.min(pA, pB, params.pAB ?? 0.57);
        const ghostBlock = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 0.75, 0.4 + pAB * 1.4, 28),
          new THREE.MeshBasicMaterial({ color: GHOST_FILL, transparent: true, opacity: 0.42 * gOp }),
        );
        ghostBlock.position.set(0, 1.45, 0);
        group.add(ghostBlock);
        const gl = makeTextSprite('Phần bị đếm trùng (+P(AB))', '#BE123C', 0.3);
        gl.position.set(0, 2.6, 0);
        group.add(gl);
        return {
          group,
          wrongValue: formatNum(pA + pB, 3),
          trueValue: formatNum(Math.min(1, pA + pB - pAB), 3),
          deltaSummary: `Dư +${formatNum(pAB, 3)}`,
        };
      }

      case 'prob-bayes': {
        const res = computeBayesBinary(
          params.prevalence ?? 0.01,
          params.sensitivity ?? 0.99,
          params.specificity ?? 0.95,
        );
        const cage = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 3.2, 3.2)),
          new THREE.LineBasicMaterial({ color: GHOST_EDGE, transparent: true, opacity: 0.85 * gOp }),
        );
        cage.position.set(0, 1.65, 0);
        group.add(cage);
        const gl = makeTextSprite(`Tưởng P(B|+) ≈ ${((params.sensitivity ?? 0.99) * 100).toFixed(0)}%`, '#BE123C', 0.32);
        gl.position.set(0, 3.95, 0);
        group.add(gl);
        return {
          group,
          wrongValue: `${((params.sensitivity ?? 0.99) * 100).toFixed(1)}%`,
          trueValue: `${(res.ppv * 100).toFixed(1)}%`,
          deltaSummary: `Lệch ${(((params.sensitivity ?? 0.99) - res.ppv) * 100).toFixed(1)}%`,
        };
      }

      case 'prob-rv1d': {
        const preset = RV1D_DISCRETE_PRESETS[Math.round(params.presetIdx ?? 1)] ?? RV1D_DISCRETE_PRESETS[1];
        const st = rv1dDiscreteStats(preset.xs, preset.ps);
        const a = params.aScale ?? 2;
        const b = params.bShift ?? 1;
        const wrongVar = Math.max(0.01, a * st.variance + b);
        const trueVar = a * a * st.variance;
        const bandW = Math.min(5.6, Math.sqrt(wrongVar) * 1.4);
        const ghostBand = new THREE.Mesh(
          new THREE.BoxGeometry(bandW, 0.12, 1.55),
          new THREE.MeshBasicMaterial({ color: GHOST_FILL, transparent: true, opacity: 0.4 * gOp }),
        );
        ghostBand.position.set(0, 0.9, 0);
        group.add(ghostBand);
        return {
          group,
          wrongValue: `D = ${formatNum(wrongVar, 2)}`,
          trueValue: `D = ${formatNum(trueVar, 2)}`,
          deltaSummary: `Lệch ${formatNum(Math.abs(trueVar - wrongVar), 2)}`,
        };
      }

      case 'prob-rv2d': {
        // Parabola Y = X^2 cloud showing rho = 0 yet perfectly dependent
        const pts: THREE.Vector3[] = [];
        for (let i = -20; i <= 20; i++) {
          const x = i / 10;
          const y = x * x * 0.55;
          pts.push(new THREE.Vector3(x * 1.2, y + 0.15, 0));
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 10, 10),
            new THREE.MeshBasicMaterial({ color: GHOST_EDGE, transparent: true, opacity: 0.9 * gOp }),
          );
          dot.position.set(x * 1.2, y + 0.15, 0);
          group.add(dot);
        }
        group.add(makeGhostTube(pts, GHOST_EDGE, 0.032, 0.85 * gOp));
        const gl = makeTextSprite('Y = X²: ρ = 0 nhưng KHÔNG độc lập!', '#BE123C', 0.3);
        gl.position.set(0, 2.75, 0);
        group.add(gl);
        return {
          group,
          wrongValue: 'ρ = 0 ⇒ độc lập',
          trueValue: 'Y = X² phụ thuộc 100%',
          deltaSummary: 'Phi tuyến đối xứng',
        };
      }

      case 'prob-distributions': {
        const n = Math.max(3, Math.round(params.n ?? 5));
        const p = params.p ?? 0.5;
        const Npop = Math.max(n + 2, Math.round(params.Npop ?? 20));
        const Kpop = Math.min(Npop, Math.max(1, Math.round(params.Kpop ?? Math.round(Npop * p))));
        const kMid = Math.round(n * p);
        const pb = binomialPmf(kMid, n, p);
        const ph = hypergeomPmf(kMid, Npop, Kpop, n);
        const marker = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 2.55, 0.52),
          new THREE.MeshBasicMaterial({ color: GHOST_FILL, transparent: true, opacity: 0.32 * gOp, wireframe: true }),
        );
        marker.position.set(0, 1.3, -0.25);
        group.add(marker);
        return {
          group,
          wrongValue: `Bin đỉnh = ${formatNum(pb, 3)}`,
          trueValue: `Hyp đỉnh = ${formatNum(ph, 3)}`,
          deltaSummary: `Lệch ${formatNum(Math.abs(ph - pb), 3)}`,
        };
      }

      case 'prob-sampling': {
        const n = Math.max(2, Math.round(params.n ?? 36));
        const wide = new THREE.Mesh(
          new THREE.BoxGeometry(5.8, 0.14, 0.85),
          new THREE.MeshBasicMaterial({ color: GHOST_FILL, transparent: true, opacity: 0.38 * gOp }),
        );
        wide.position.set(0, 1.2, 0.7);
        group.add(wide);
        return {
          group,
          wrongValue: 'Độ rộng = σ',
          trueValue: `SE = σ/√${n}`,
          deltaSummary: `Co hẹp ${formatNum(Math.sqrt(n), 2)}×`,
        };
      }

      case 'prob-estimation': {
        const ghostArrow = makeGhostDashedLine(
          [new THREE.Vector3(-1.4, 2.0, 0), new THREE.Vector3(1.4, 2.0, 0)],
          GHOST_EDGE,
          0.95 * gOp,
        );
        group.add(ghostArrow);
        const gl = makeTextSprite('Sai: nghĩ μ nhảy qua lại!', '#BE123C', 0.3);
        gl.position.set(0, 2.35, 0);
        group.add(gl);
        return {
          group,
          wrongValue: 'μ ngẫu nhiên',
          trueValue: 'μ cố định, khoảng ngẫu nhiên',
          deltaSummary: 'Tỷ lệ phủ = 1 − α',
        };
      }

      case 'prob-hypothesis': {
        const alpha = params.alpha ?? 0.04;
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(5.8, 0.9),
          new THREE.MeshBasicMaterial({ color: GHOST_FILL, transparent: true, opacity: 0.28 * gOp, side: THREE.DoubleSide }),
        );
        plane.position.set(0, 0.5, -0.7);
        group.add(plane);
        return {
          group,
          wrongValue: `Tưởng β = 1 − α = ${formatNum(1 - alpha, 2)}`,
          trueValue: 'β phụ thuộc n và Δ',
          deltaSummary: 'Cố định n: α↓ ⇒ β↑',
        };
      }

      case 'prob-regression': {
        const fit = fitOlsRegression(XSTK_RAIN_DATA);
        const x0 = params.x0 ?? 4.8;
        const tCrit = studentTInvUpper(0.01, Math.max(1, fit.n - 2));
        const lev = 1 / fit.n + ((x0 - fit.xBar) ** 2) / fit.sxx;
        const ci = tCrit * fit.s * Math.sqrt(lev);
        const pi = tCrit * fit.s * Math.sqrt(1 + lev);
        const toX = (x: number) => ((x - 5.0) / 3.4) * 3.0;
        const toY = (y: number) => ((y - 102) / 48) * 2.9 + 0.15;
        const yh0 = fit.a + fit.b * x0;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, Math.max(0.2, toY(yh0 + ci) - toY(yh0 - ci)), 0.3),
          new THREE.MeshBasicMaterial({ color: GHOST_FILL, transparent: true, opacity: 0.45 * gOp }),
        );
        box.position.set(toX(x0), toY(yh0), 0.1);
        group.add(box);
        return {
          group,
          wrongValue: `CI ±${formatNum(ci, 2)}`,
          trueValue: `PI ±${formatNum(pi, 2)}`,
          deltaSummary: `Thiếu ±${formatNum(pi - ci, 2)}`,
        };
      }

      default:
        return null;
    }
  } catch {
    return null;
  }
}
