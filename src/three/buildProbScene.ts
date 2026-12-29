import * as THREE from 'three';
import {
  binomialPmf,
  bivariateNormalPdf,
  chiSqPdf,
  computeBayesBinary,
  computeRv2dStats,
  fitOlsRegression,
  hypergeomPmf,
  normalCdf,
  normalInvCdf,
  normalPdf,
  RV1D_DISCRETE_PRESETS,
  rv1dDiscreteStats,
  RV2D_TABLES,
  seededRand,
  studentTInvUpper,
  studentTPdf,
  XSTK_RAIN_DATA,
} from '../lib/probMath';
import type { ModuleId, ParamValues } from '../types/math';
import {
  makeDashedLine,
  makeSolidLine,
  makeTextSprite,
  makeTubeCurve,
} from './helpers';

const VIOLET = 0x7c3aed;
const VIOLET_LIGHT = 0xa78bfa;
const EMERALD = 0x059669;
const AMBER = 0xd97706;
const CORAL = 0xe11d48;
const SKY = 0x0284c7;
const SLATE = 0x94a3b8;
const SLATE_DARK = 0x475569;

function addFloorGrid(group: THREE.Group, size = 7, divisions = 14) {
  const grid = new THREE.GridHelper(size, divisions, 0xcbd5e1, 0xe2e8f0);
  grid.position.y = 0.002;
  group.add(grid);
}

function addBoxBar(
  group: THREE.Group,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: number,
  opacity = 0.92,
) {
  const safeH = Math.max(0.025, h);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, safeH, d),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.35,
      metalness: 0.08,
      transparent: opacity < 1,
      opacity,
    }),
  );
  mesh.position.set(x, safeH / 2, z);
  group.add(mesh);
  return mesh;
}

function addRibbonArea(
  group: THREE.Group,
  pts: Array<{ x: number; y: number }>,
  z: number,
  color: number,
  opacity = 0.45,
) {
  if (pts.length < 2) return;
  const shape = new THREE.Shape();
  shape.moveTo(pts[0].x, 0);
  for (const p of pts) shape.lineTo(p.x, Math.max(0, p.y));
  shape.lineTo(pts[pts.length - 1].x, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mesh.position.z = z;
  group.add(mesh);
}

function addParametricSurface(
  group: THREE.Group,
  nx: number,
  nz: number,
  evalFn: (u: number, v: number) => [number, number, number],
  colorFn: (u: number, v: number, y: number) => THREE.Color,
  opacity = 0.88,
) {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= nx; i++) {
    const u = i / nx;
    for (let j = 0; j <= nz; j++) {
      const v = j / nz;
      const [px, py, pz] = evalFn(u, v);
      positions.push(px, py, pz);
      const c = colorFn(u, v, py);
      colors.push(c.r, c.g, c.b);
    }
  }
  const stride = nz + 1;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.08,
    side: THREE.DoubleSide,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);
  return mesh;
}

export function buildProbScene(
  moduleId: ModuleId,
  params: ParamValues,
  showGrid: boolean,
): THREE.Group | null {
  if (!moduleId.startsWith('prob-')) return null;

  const root = new THREE.Group();
  if (showGrid) addFloorGrid(root, 7.6, 12);

  switch (moduleId) {
    // -------------------- 4.1 BIẾN CỐ & KHÔNG GIAN MẪU --------------------
    case 'prob-events': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        // 3D translucent Venn slabs
        const pA = params.pA ?? 0.67;
        const pB = params.pB ?? 0.8;
        const pAB = Math.min(pA, pB, params.pAB ?? 0.57);
        const rA = 0.8 + pA * 1.15;
        const rB = 0.8 + pB * 1.15;
        const overlapRatio = pAB / Math.max(0.01, Math.min(pA, pB));
        const sep = Math.max(0.35, (rA + rB) * (1 - 0.68 * overlapRatio));

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(6.8, 0.08, 4.4),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 }),
        );
        base.position.y = 0.04;
        root.add(base);

        const cylA = new THREE.Mesh(
          new THREE.CylinderGeometry(rA, rA, 0.55, 48),
          new THREE.MeshStandardMaterial({
            color: VIOLET,
            transparent: true,
            opacity: 0.45,
            roughness: 0.25,
          }),
        );
        cylA.position.set(-sep / 2, 0.36, 0);
        root.add(cylA);

        const cylB = new THREE.Mesh(
          new THREE.CylinderGeometry(rB, rB, 0.55, 48),
          new THREE.MeshStandardMaterial({
            color: EMERALD,
            transparent: true,
            opacity: 0.42,
            roughness: 0.25,
          }),
        );
        cylB.position.set(sep / 2, 0.42, 0);
        root.add(cylB);

        // Amber overlap indicator column
        if (pAB > 0.01) {
          const ovH = 0.65 + pAB * 1.6;
          const ovR = Math.max(0.22, Math.sqrt(pAB) * 0.95);
          const ov = new THREE.Mesh(
            new THREE.CylinderGeometry(ovR, ovR, ovH, 32),
            new THREE.MeshStandardMaterial({
              color: AMBER,
              transparent: true,
              opacity: 0.72,
              roughness: 0.3,
            }),
          );
          ov.position.set(0, 0.08 + ovH / 2, 0);
          root.add(ov);
          const ovLbl = makeTextSprite(`A∩B = ${pAB.toFixed(2)}`, '#B45309', 0.36);
          ovLbl.position.set(0, ovH + 0.45, 0);
          root.add(ovLbl);
        }

        const lA = makeTextSprite(`P(A) = ${pA.toFixed(2)}`, '#6D28D9', 0.36);
        lA.position.set(-sep / 2 - rA * 0.45, 1.05, 0);
        root.add(lA);
        const lB = makeTextSprite(`P(B) = ${pB.toFixed(2)}`, '#047857', 0.36);
        lB.position.set(sep / 2 + rB * 0.45, 1.15, 0);
        root.add(lB);
        const lOm = makeTextSprite('Ω', '#475569', 0.4);
        lOm.position.set(-2.9, 0.38, 1.75);
        root.add(lOm);
        return root;
      }

      // 6x6 Two-dice sample space with simulated frequency heights
      const k = Math.round(params.sumLimit ?? 8);
      const trials = Math.max(20, Math.round(params.trials ?? 120));
      const rng = seededRand(Math.round(params.seed ?? 1) * 7919);
      const counts = Array.from({ length: 6 }, () => Array(6).fill(0));
      for (let i = 0; i < trials; i++) {
        const d1 = Math.floor(rng() * 6);
        const d2 = Math.floor(rng() * 6);
        counts[d1][d2]++;
      }
      const maxC = Math.max(1, ...counts.flat());
      for (let x = 0; x < 6; x++) {
        for (let y = 0; y < 6; y++) {
          const sum = x + 1 + (y + 1);
          const isFav = sum < k;
          const h = 0.25 + (counts[x][y] / maxC) * 1.9 + (isFav ? 0.35 : 0);
          const px = (x - 2.5) * 0.85;
          const pz = (y - 2.5) * 0.85;
          addBoxBar(
            root,
            px,
            pz,
            0.66,
            0.66,
            h,
            isFav ? VIOLET : SLATE,
            isFav ? 0.92 : 0.45,
          );
          if (x === 0) {
            const lbl = makeTextSprite(`${y + 1}`, '#475569', 0.26);
            lbl.position.set(-3.15, 0.25, pz);
            root.add(lbl);
          }
          if (y === 5) {
            const lbl = makeTextSprite(`${x + 1}`, '#475569', 0.26);
            lbl.position.set(px, 0.25, 3.1);
            root.add(lbl);
          }
        }
      }
      const title = makeTextSprite(`X + Y < ${k} (màu tím)`, '#6D28D9', 0.36);
      title.position.set(0, 2.95, 0);
      root.add(title);
      return root;
    }

    // -------------------- 4.2 BAYES & XÁC SUẤT ĐẦY ĐỦ --------------------
    case 'prob-bayes': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        // 3-machine partition tree in 3D
        const b1 = params.b1 ?? 0.3;
        const b2 = Math.min(0.95 - b1, params.b2 ?? 0.45);
        const b3 = Math.max(0.02, 1 - b1 - b2);
        const d1 = params.d1 ?? 0.02;
        const d2 = params.d2 ?? 0.03;
        const d3 = params.d3 ?? 0.02;
        const pA = Math.max(1e-6, b1 * d1 + b2 * d2 + b3 * d3);
        const branches = [
          { name: 'B₁', p: b1, d: d1, x: -2.4, color: VIOLET },
          { name: 'B₂', p: b2, d: d2, x: 0, color: EMERALD },
          { name: 'B₃', p: b3, d: d3, x: 2.4, color: SKY },
        ];
        const origin = new THREE.Vector3(0, 0.15, -2.5);
        const rootOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 24, 24),
          new THREE.MeshStandardMaterial({ color: SLATE_DARK }),
        );
        rootOrb.position.copy(origin);
        root.add(rootOrb);

        for (const br of branches) {
          const mid = new THREE.Vector3(br.x, 0.35 + br.p * 2.2, 0);
          root.add(makeTubeCurve([origin, mid], br.color, 0.04 + br.p * 0.08));
          addBoxBar(root, br.x, 0, 1.15, 0.9, 0.25 + br.p * 2.5, br.color, 0.72);
          const post = (br.p * br.d) / pA;
          const end = new THREE.Vector3(br.x, 0.35 + post * 2.6, 2.3);
          root.add(makeTubeCurve([mid, end], CORAL, 0.035 + post * 0.09));
          addBoxBar(root, br.x, 2.3, 0.8, 0.8, 0.25 + post * 2.8, CORAL, 0.88);
          const l1 = makeTextSprite(`${br.name}: ${(br.p * 100).toFixed(0)}%`, '#334155', 0.3);
          l1.position.set(br.x, 0.8 + br.p * 2.5, 0);
          root.add(l1);
          const l2 = makeTextSprite(`P(${br.name}|A)=${(post * 100).toFixed(1)}%`, '#BE123C', 0.28);
          l2.position.set(br.x, 0.85 + post * 2.8, 2.3);
          root.add(l2);
        }
        return root;
      }

      // 1,000-element cube split into TP / FP / TN / FN
      const res = computeBayesBinary(
        params.prevalence ?? 0.01,
        params.sensitivity ?? 0.99,
        params.specificity ?? 0.95,
      );
      const nTP = Math.max(res.tp > 0 ? 1 : 0, Math.round(res.tp * 1000));
      const nFP = Math.round(res.fp * 1000);
      const nFN = Math.round(res.fn * 1000);

      const cubeGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
      const matTP = new THREE.MeshStandardMaterial({ color: VIOLET, roughness: 0.3 });
      const matFP = new THREE.MeshStandardMaterial({ color: CORAL, roughness: 0.3 });
      const matFN = new THREE.MeshStandardMaterial({ color: AMBER, roughness: 0.3 });
      const matTN = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.32,
        roughness: 0.5,
      });

      const instTP = new THREE.InstancedMesh(cubeGeo, matTP, Math.max(1, nTP));
      const instFP = new THREE.InstancedMesh(cubeGeo, matFP, Math.max(1, nFP));
      const instFN = new THREE.InstancedMesh(cubeGeo, matFN, Math.max(1, nFN));
      const nTN = Math.max(1, 1000 - nTP - nFP - nFN);
      const instTN = new THREE.InstancedMesh(cubeGeo, matTN, nTN);
      let iTP = 0, iFP = 0, iFN = 0, iTN = 0;
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 1000; i++) {
        const ix = i % 10;
        const iy = Math.floor(i / 100);
        const iz = Math.floor((i % 100) / 10);
        dummy.position.set((ix - 4.5) * 0.31, 0.16 + iy * 0.31, (iz - 4.5) * 0.31);
        dummy.updateMatrix();
        if (i < nTP) {
          instTP.setMatrixAt(iTP++, dummy.matrix);
        } else if (i < nTP + nFN) {
          instFN.setMatrixAt(iFN++, dummy.matrix);
        } else if (i < nTP + nFN + nFP) {
          instFP.setMatrixAt(iFP++, dummy.matrix);
        } else if (iTN < nTN) {
          instTN.setMatrixAt(iTN++, dummy.matrix);
        }
      }
      instTP.count = iTP;
      instFP.count = iFP;
      instFN.count = iFN;
      instTN.count = iTN;
      root.add(instTP, instFP, instFN, instTN);

      const lbl = makeTextSprite(
        `TP=${nTP} | FP=${nFP} → P(B|+)=${(res.ppv * 100).toFixed(1)}%`,
        '#6D28D9',
        0.38,
      );
      lbl.position.set(0, 3.65, 0);
      root.add(lbl);
      return root;
    }

    // -------------------- 4.3 BNN 1 CHIỀU (CẦU BẬP BÊNH) --------------------
    case 'prob-rv1d': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        // Continuous PDF f(x) = 20000 / x^3 (x >= 100) + CDF
        const lo = Math.max(100, Math.min(params.cutA ?? 120, params.cutB ?? 250));
        const hi = Math.max(lo + 5, Math.max(params.cutA ?? 120, params.cutB ?? 250));
        const toX = (x: number) => ((x - 100) / 350) * 6.4 - 3.2;
        const pdfScale = 140;
        const pdfPts: THREE.Vector3[] = [];
        const cdfPts: THREE.Vector3[] = [];
        const shadePts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= 70; i++) {
          const x = 100 + (i / 70) * 350;
          const f = 20000 / (x * x * x);
          const F = 1 - 10000 / (x * x);
          const px = toX(x);
          const py = Math.min(2.9, f * pdfScale);
          pdfPts.push(new THREE.Vector3(px, py, 0));
          cdfPts.push(new THREE.Vector3(px, F * 2.2, -1.2));
          if (x >= lo && x <= hi) shadePts.push({ x: px, y: py });
        }
        root.add(makeTubeCurve(pdfPts, VIOLET, 0.055));
        root.add(makeTubeCurve(cdfPts, SKY, 0.04));
        addRibbonArea(root, shadePts, 0, EMERALD, 0.45);
        // Mean marker x = 200
        const mx = toX(200);
        root.add(makeDashedLine([new THREE.Vector3(mx, 0, 0), new THREE.Vector3(mx, 2.5, 0)], AMBER));
        const lMean = makeTextSprite('E(X) = 200h', '#B45309', 0.34);
        lMean.position.set(mx, 2.75, 0);
        root.add(lMean);
        const lCdf = makeTextSprite('CDF F(x)', '#0369A1', 0.32);
        lCdf.position.set(2.4, 2.35, -1.2);
        root.add(lCdf);
        return root;
      }

      // Discrete seesaw center of mass E(X)
      const preset = RV1D_DISCRETE_PRESETS[Math.round(params.presetIdx ?? 0)] ?? RV1D_DISCRETE_PRESETS[0];
      const st = rv1dDiscreteStats(preset.xs, preset.ps);
      const a = params.aScale ?? 1;
      const b = params.bShift ?? 0;
      const toX = (x: number) => (x - 1.5) * 1.45;

      // Seesaw plank at y = 0.75
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.14, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }),
      );
      plank.position.set(0, 0.75, 0);
      root.add(plank);

      // Fulcrum wedge at E(X)
      const fulcrumX = toX(st.mean);
      const fulcrum = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.68, 4),
        new THREE.MeshStandardMaterial({ color: AMBER, roughness: 0.35 }),
      );
      fulcrum.position.set(fulcrumX, 0.34, 0);
      fulcrum.rotation.y = Math.PI / 4;
      root.add(fulcrum);

      // Sigma band
      const sdLeft = toX(st.mean - st.std);
      const sdRight = toX(st.mean + st.std);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.2, sdRight - sdLeft), 0.04, 1.35),
        new THREE.MeshBasicMaterial({ color: EMERALD, transparent: true, opacity: 0.4 }),
      );
      band.position.set((sdLeft + sdRight) / 2, 0.84, 0);
      root.add(band);

      preset.xs.forEach((x, idx) => {
        const px = toX(x);
        const h = Math.max(0.18, preset.ps[idx] * 4.2);
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, h, 0.62),
          new THREE.MeshStandardMaterial({ color: VIOLET, roughness: 0.32 }),
        );
        bar.position.set(px, 0.82 + h / 2, 0);
        root.add(bar);
        const lbl = makeTextSprite(`x=${x} (${(preset.ps[idx] * 100).toFixed(0)}%)`, '#475569', 0.25);
        lbl.position.set(px, 0.96 + h, 0);
        root.add(lbl);
      });

      const meanLbl = makeTextSprite(
        `μ=${st.mean.toFixed(2)} | D(${a.toFixed(1)}X+${b.toFixed(1)})=${(a * a * st.variance).toFixed(2)}`,
        '#B45309',
        0.34,
      );
      meanLbl.position.set(fulcrumX, 3.15, 0);
      root.add(meanLbl);
      return root;
    }

    // -------------------- 4.4 BNN 2 CHIỀU --------------------
    case 'prob-rv2d': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        const rho = Math.max(-0.95, Math.min(0.95, params.rho ?? 0.65));
        const sliceY = params.sliceY ?? 0.8;
        const scaleH = 12.0;
        addParametricSurface(
          root,
          44,
          44,
          (u, v) => {
            const x = -2.6 + u * 5.2;
            const y = -2.6 + v * 5.2;
            const f = bivariateNormalPdf(x, y, rho);
            return [x, f * scaleH, y];
          },
          (_u, _v, h) => new THREE.Color().setHSL(0.73 - Math.min(0.28, h * 0.1), 0.72, 0.56 + Math.min(0.18, h * 0.05)),
          0.84,
        );
        // Conditional slice curve at Y = sliceY
        const slicePts: THREE.Vector3[] = [];
        for (let i = 0; i <= 50; i++) {
          const x = -2.6 + (i / 50) * 5.2;
          slicePts.push(new THREE.Vector3(x, bivariateNormalPdf(x, sliceY, rho) * scaleH + 0.03, sliceY));
        }
        root.add(makeTubeCurve(slicePts, AMBER, 0.055));
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(5.4, 2.8),
          new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.14, side: THREE.DoubleSide }),
        );
        plane.position.set(0, 1.4, sliceY);
        root.add(plane);

        const lbl = makeTextSprite(`ρ = ${rho.toFixed(2)} | E(X|y₀=${sliceY.toFixed(1)}) = ${(rho * sliceY).toFixed(2)}`, '#6D28D9', 0.34);
        lbl.position.set(0, 3.3, sliceY);
        root.add(lbl);
        return root;
      }

      // Discrete 3x3 joint bars + marginal back walls
      const tbl = RV2D_TABLES[Math.round(params.tableIdx ?? 1)] ?? RV2D_TABLES[1];
      const st = computeRv2dStats(tbl);
      const maxP = Math.max(0.05, ...tbl.probs.flat());
      for (let i = 0; i < tbl.xs.length; i++) {
        for (let j = 0; j < tbl.ys.length; j++) {
          const p = tbl.probs[i][j];
          const px = (i - 1) * 1.4;
          const pz = (j - 1) * 1.4;
          addBoxBar(root, px, pz, 0.85, 0.85, (p / maxP) * 2.2, VIOLET, p > 0 ? 0.92 : 0.15);
        }
      }
      // Marginal g(x) along back wall z = -2.8
      st.gx.forEach((g, i) => {
        const px = (i - 1) * 1.4;
        addBoxBar(root, px, -2.75, 0.8, 0.25, g * 3.1, EMERALD, 0.85);
      });
      // Marginal h(y) along side wall x = -2.8
      st.hy.forEach((h, j) => {
        const pz = (j - 1) * 1.4;
        addBoxBar(root, -2.75, pz, 0.25, 0.8, h * 3.1, SKY, 0.85);
      });
      const lbl = makeTextSprite(`Cov=${st.cov.toFixed(3)} | ρ=${st.rho.toFixed(3)}`, '#6D28D9', 0.36);
      lbl.position.set(0, 3.0, 0);
      root.add(lbl);
      return root;
    }

    // -------------------- 4.5 PHÂN PHỐI THÔNG DỤNG + GALTON --------------------
    case 'prob-distributions': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        const mu = params.mu ?? 800;
        const sigma = Math.max(0.5, params.sigma ?? 40);
        const aCut = Math.min(params.aCut ?? 778, params.bCut ?? 834);
        const bCut = Math.max(params.aCut ?? 778, params.bCut ?? 834);
        const zLo = (aCut - mu) / sigma;
        const zHi = (bCut - mu) / sigma;
        const pts: THREE.Vector3[] = [];
        const shade: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= 80; i++) {
          const z = -3.4 + (i / 80) * 6.8;
          const x = z * 0.95;
          const y = normalPdf(z) * 6.0;
          pts.push(new THREE.Vector3(x, y, 0));
          if (z >= zLo && z <= zHi) shade.push({ x, y });
        }
        root.add(makeTubeCurve(pts, VIOLET, 0.06));
        addRibbonArea(root, shade, 0, EMERALD, 0.48);
        const pArea = normalCdf(bCut, mu, sigma) - normalCdf(aCut, mu, sigma);
        const lbl = makeTextSprite(
          `P(${aCut.toFixed(0)}≤X≤${bCut.toFixed(0)}) = ${(pArea * 100).toFixed(2)}%`,
          '#047857',
          0.38,
        );
        lbl.position.set(0, 2.9, 0);
        root.add(lbl);
        return root;
      }

      // Binomial bars + optional Hypergeometric overlay + mini Galton pegs behind
      const n = Math.max(3, Math.round(params.n ?? 15));
      const p = Math.max(0.05, Math.min(0.95, params.p ?? 0.4));
      const showHyper = (params.showHyper ?? 1) > 0.5;
      const Npop = Math.max(n + 2, Math.round(params.Npop ?? 20));
      const Kpop = Math.min(Npop, Math.max(1, Math.round(params.Kpop ?? Math.round(Npop * p))));
      const spacing = Math.min(0.55, 6.4 / (n + 1));
      const maxP = Math.max(
        0.1,
        ...Array.from({ length: n + 1 }, (_, k) => binomialPmf(k, n, p)),
      );
      for (let k = 0; k <= n; k++) {
        const px = (k - n / 2) * spacing;
        const pb = binomialPmf(k, n, p);
        addBoxBar(root, px, 0.5, spacing * 0.65, 0.45, (pb / maxP) * 2.4, VIOLET, 0.9);
        if (showHyper) {
          const ph = hypergeomPmf(k, Npop, Kpop, n);
          addBoxBar(root, px, -0.25, spacing * 0.58, 0.38, (ph / maxP) * 2.4, AMBER, 0.85);
        }
      }
      // Mini Galton board pegs & animated falling beads at z = -1.6
      const rows = 6;
      const pegGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.25, 10);
      const pegMat = new THREE.MeshStandardMaterial({ color: SLATE_DARK });
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c <= r; c++) {
          const peg = new THREE.Mesh(pegGeo, pegMat);
          peg.rotation.x = Math.PI / 2;
          peg.position.set((c - r / 2) * 0.46, 3.2 - r * 0.32, -1.6);
          root.add(peg);
        }
      }
      const phase = params.animPhase ?? 0.5;
      const beadGeo = new THREE.SphereGeometry(0.075, 14, 14);
      const beadMat = new THREE.MeshStandardMaterial({ color: SKY, roughness: 0.2 });
      const rng = seededRand(42);
      for (let b = 0; b < 18; b++) {
        const t = (phase + b * 0.13) % 1;
        let xAcc = 0;
        const steps = Math.floor(t * rows);
        for (let s = 0; s < steps; s++) xAcc += rng() < p ? 0.23 : -0.23;
        const bead = new THREE.Mesh(beadGeo, beadMat);
        bead.position.set(xAcc, 3.4 - t * 2.2, -1.6);
        root.add(bead);
      }
      const lbl = makeTextSprite(
        showHyper ? `B(${n}, ${p.toFixed(2)}) vs H(${Npop},${n},${Kpop})` : `B(${n}, ${p.toFixed(2)})`,
        '#6D28D9',
        0.35,
      );
      lbl.position.set(0, 3.7, 0);
      root.add(lbl);
      return root;
    }

    // -------------------- 4.6 CLT, STUDENT-t & CHI-SQUARE --------------------
    case 'prob-sampling': {
      const mode = Math.round(params.mode ?? 0);
      const df = Math.max(1, Math.round(params.df ?? 8));
      if (mode === 1) {
        // 3D surface of Student-t over df (1..30) vs Z ridge
        addParametricSurface(
          root,
          44,
          24,
          (u, v) => {
            const x = -3.8 + u * 7.6;
            const d = 1 + v * 29;
            return [x * 0.82, studentTPdf(x, d) * 6.0, -2.5 + v * 5.0];
          },
          (_u, v, y) => new THREE.Color().setHSL(0.74 - v * 0.2, 0.72, 0.48 + Math.min(0.2, y * 0.06)),
          0.84,
        );
        // Active slice at ν = df
        const zSlice = -2.5 + ((Math.min(30, df) - 1) / 29) * 5.0;
        const slicePts: THREE.Vector3[] = [];
        const zPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 60; i++) {
          const x = -3.8 + (i / 60) * 7.6;
          slicePts.push(new THREE.Vector3(x * 0.82, studentTPdf(x, df) * 6.0 + 0.04, zSlice));
          zPts.push(new THREE.Vector3(x * 0.82, normalPdf(x) * 6.0 + 0.04, zSlice));
        }
        root.add(makeTubeCurve(slicePts, AMBER, 0.055));
        root.add(makeTubeCurve(zPts, EMERALD, 0.04));
        const lbl = makeTextSprite(`t(ν=${df}) vs Z ~ N(0,1)`, '#B45309', 0.36);
        lbl.position.set(0, 2.95, zSlice);
        root.add(lbl);
        return root;
      }

      if (mode === 2) {
        // 3D Chi-square surface over df
        addParametricSurface(
          root,
          44,
          24,
          (u, v) => {
            const x = 0.08 + u * 26;
            const d = 1 + v * 15;
            return [-3.2 + u * 6.4, Math.min(2.8, chiSqPdf(x, d) * 10.5), -2.5 + v * 5.0];
          },
          (_u, v) => new THREE.Color().setHSL(0.76 - v * 0.25, 0.68, 0.52),
          0.86,
        );
        const zSlice = -2.5 + ((Math.min(16, df) - 1) / 15) * 5.0;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 60; i++) {
          const x = 0.08 + (i / 60) * 26;
          pts.push(new THREE.Vector3(-3.2 + (i / 60) * 6.4, Math.min(2.85, chiSqPdf(x, df) * 10.5 + 0.04), zSlice));
        }
        root.add(makeTubeCurve(pts, AMBER, 0.055));
        const lbl = makeTextSprite(`χ²(ν=${df})`, '#B45309', 0.38);
        lbl.position.set(0, 3.05, zSlice);
        root.add(lbl);
        return root;
      }

      // CLT sampling station
      const popType = Math.round(params.popType ?? 1);
      const n = Math.max(2, Math.round(params.n ?? 30));
      const bins = 18;
      const counts = Array(bins).fill(0);
      const rng = seededRand(123 + n * 17 + popType * 991);
      const mRuns = 400;
      for (let r = 0; r < mRuns; r++) {
        let sum = 0;
        for (let i = 0; i < n; i++) {
          const u = Math.max(1e-5, rng());
          if (popType === 0) sum += u;
          else if (popType === 1) sum += -Math.log(u) * 0.5;
          else {
            const v = Math.max(1e-5, rng());
            sum += 0.5 + 0.22 * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
          }
        }
        const mean = sum / n;
        const bi = Math.max(0, Math.min(bins - 1, Math.floor(mean * bins)));
        counts[bi]++;
      }
      const maxC = Math.max(1, ...counts);
      for (let i = 0; i < bins; i++) {
        const px = -3.1 + (i / (bins - 1)) * 6.2;
        addBoxBar(root, px, 0.7, 0.28, 0.65, (counts[i] / maxC) * 2.5, VIOLET, 0.9);
        // Population silhouette behind
        const u = (i + 0.5) / bins;
        const popH =
          popType === 0 ? 1.1 : popType === 1 ? 2.2 * Math.exp(-3.2 * u) : 1.9 * Math.exp(-12 * (u - 0.5) ** 2);
        addBoxBar(root, px, -1.35, 0.28, 0.45, popH, SLATE, 0.42);
      }
      const lbl = makeTextSprite(`Phân phối X̄ (n = ${n})`, '#6D28D9', 0.36);
      lbl.position.set(0, 3.05, 0.7);
      root.add(lbl);
      const popLbl = makeTextSprite('Tổng thể gốc', '#475569', 0.32);
      popLbl.position.set(0, 2.55, -1.35);
      root.add(popLbl);
      return root;
    }

    // -------------------- 4.7 THÁC 50 KHOẢNG TIN CẬY --------------------
    case 'prob-estimation': {
      const mode = Math.round(params.mode ?? 0);
      const conf = params.confLevel ?? 95;
      const alpha = 1 - conf / 100;
      const n = Math.max(7, Math.round(params.n ?? 35));
      const z = mode === 1 ? studentTInvUpper(alpha / 2, Math.max(1, n - 1)) : normalInvCdf(1 - alpha / 2);
      const halfBase = z / Math.sqrt(Math.max(4, n));
      const halfVis = Math.max(0.28, Math.min(2.6, halfBase * 4.4));
      const sdSample = halfVis / Math.max(1.2, z);
      const rng = seededRand(Math.round(params.seed ?? 1) * 4099 + n);

      // True μ pillar
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 3.6, 16),
        new THREE.MeshStandardMaterial({ color: VIOLET, emissive: VIOLET, emissiveIntensity: 0.2 }),
      );
      pillar.position.set(0, 1.8, 0);
      root.add(pillar);

      const nBars = 40;
      let hits = 0;
      for (let i = 0; i < nBars; i++) {
        const u1 = Math.max(1e-6, rng());
        const u2 = rng();
        const stdNorm = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        const cx = stdNorm * sdSample;
        const ok = Math.abs(cx) <= halfVis;
        if (ok) hits++;
        const zPos = -2.9 + (i / (nBars - 1)) * 5.8;
        const yPos = 0.28 + ((i % 5) * 0.42);
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(halfVis * 2, 0.085, 0.085),
          new THREE.MeshStandardMaterial({
            color: ok ? EMERALD : CORAL,
            roughness: 0.35,
          }),
        );
        bar.position.set(cx, yPos, zPos);
        root.add(bar);
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 10, 10),
          new THREE.MeshStandardMaterial({ color: ok ? EMERALD : CORAL }),
        );
        dot.position.set(cx, yPos, zPos);
        root.add(dot);
      }
      const lbl = makeTextSprite(
        `Phủ thật: ${hits}/${nBars} (${((hits / nBars) * 100).toFixed(0)}%) | Mức ${conf}%`,
        '#6D28D9',
        0.36,
      );
      lbl.position.set(0, 3.85, 0);
      root.add(lbl);
      return root;
    }

    // -------------------- 4.8 KIỂM ĐỊNH & LỰC KIỂM ĐỊNH 3D --------------------
    case 'prob-hypothesis': {
      const sided = Math.round(params.sided ?? 1);
      const alpha = Math.max(0.005, Math.min(0.2, params.alpha ?? 0.04));
      const n = Math.max(12, Math.round(params.n ?? 100));
      const effect = Math.max(0.05, params.effect ?? 0.2);
      const testType = Math.round(params.testType ?? 1);
      const ncp = effect * Math.sqrt(n);
      const zCrit = sided === 0 ? normalInvCdf(1 - alpha / 2) : normalInvCdf(1 - alpha);
      const critVis = sided < 0 ? -zCrit : zCrit;

      // H0 curve (front) and H1 curve (shifted)
      const h0Pts: THREE.Vector3[] = [];
      const h1Pts: THREE.Vector3[] = [];
      const alphaShade: Array<{ x: number; y: number }> = [];
      const betaShade: Array<{ x: number; y: number }> = [];
      const powerShade: Array<{ x: number; y: number }> = [];
      const shift = Math.min(3.5, Math.max(0.8, ncp * (sided < 0 ? -1 : 1)));
      const toX = (z: number) => z * 0.72;
      for (let i = 0; i <= 80; i++) {
        const z = -3.8 + (i / 80) * 7.6;
        const y0 = normalPdf(z) * 5.6;
        const y1 = normalPdf(z - shift) * 5.6;
        h0Pts.push(new THREE.Vector3(toX(z), y0, 0.7));
        h1Pts.push(new THREE.Vector3(toX(z), y1, -0.7));
        const inRej = sided === 0 ? Math.abs(z) >= zCrit : sided > 0 ? z >= critVis : z <= critVis;
        if (inRej) {
          alphaShade.push({ x: toX(z), y: y0 });
          powerShade.push({ x: toX(z), y: y1 });
        } else {
          betaShade.push({ x: toX(z), y: y1 });
        }
      }
      root.add(makeTubeCurve(h0Pts, VIOLET, 0.055));
      root.add(makeTubeCurve(h1Pts, EMERALD, 0.055));
      addRibbonArea(root, alphaShade, 0.7, CORAL, 0.65);
      addRibbonArea(root, betaShade, -0.7, AMBER, 0.45);
      addRibbonArea(root, powerShade, -0.7, EMERALD, 0.55);

      // Observed test statistic stake
      const zObs =
        testType === 1
          ? (0.7 - 0.6) / Math.sqrt((0.6 * 0.4) / n)
          : testType === 0
            ? (7.8 - 8.0) / (0.5 / Math.sqrt(n))
            : (42 - 46) / (11.9 / Math.sqrt(n));
      const ox = Math.max(-3.2, Math.min(3.2, toX(zObs)));
      const stake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 2.7, 14),
        new THREE.MeshStandardMaterial({ color: VIOLET }),
      );
      stake.position.set(ox, 1.35, 0.7);
      root.add(stake);

      const lbl = makeTextSprite(`z_obs = ${zObs.toFixed(2)} | α = ${alpha.toFixed(2)}`, '#6D28D9', 0.36);
      lbl.position.set(0, 3.05, 0);
      root.add(lbl);
      return root;
    }

    // -------------------- 4.9 HỒI QUY, TƯƠNG QUAN & DỰ BÁO (CAPSTONE) --------------------
    case 'prob-regression': {
      const mode = Math.round(params.mode ?? 0);
      const showOutlier = (params.showOutlier ?? 0) > 0.5;
      const pts = showOutlier ? [...XSTK_RAIN_DATA, { x: 7.8, y: 148 }] : XSTK_RAIN_DATA;
      const fit = fitOlsRegression(pts);

      if (mode === 1) {
        // 3D SSE(a, b) optimization bowl linking ĐSTT + GT2 + XSTK
        const aMin = fit.a - 16, aMax = fit.a + 16;
        const bMin = fit.b - 3.2, bMax = fit.b + 3.2;
        const sse = (a: number, b: number) =>
          pts.reduce((s, p) => s + (p.y - (a + b * p.x)) ** 2, 0);
        const sseMin = sse(fit.a, fit.b);
        const sseSpan = Math.max(100, sse(aMax, bMax) - sseMin);
        addParametricSurface(
          root,
          36,
          36,
          (u, v) => {
            const a = aMin + u * (aMax - aMin);
            const b = bMin + v * (bMax - bMin);
            const val = sse(a, b);
            const h = Math.min(3.2, ((val - sseMin) / sseSpan) * 5.2);
            return [-2.6 + u * 5.2, h + 0.12, -2.6 + v * 5.2];
          },
          (_u, _v, y) => new THREE.Color().setHSL(0.74 - Math.min(0.42, y * 0.12), 0.72, 0.52),
          0.86,
        );
        const minDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 20, 20),
          new THREE.MeshStandardMaterial({ color: EMERALD }),
        );
        minDot.position.set(0, 0.14, 0);
        root.add(minDot);
        const lbl = makeTextSprite(`Cực tiểu SSE(${fit.a.toFixed(1)}, ${fit.b.toFixed(2)}) = ${sseMin.toFixed(0)}`, '#047857', 0.34);
        lbl.position.set(0, 3.55, 0);
        root.add(lbl);
        return root;
      }

      const toX = (x: number) => ((x - 5.0) / 3.4) * 3.0;
      const toY = (y: number) => ((y - 102) / 48) * 2.9 + 0.15;

      // Data points
      pts.forEach((p, idx) => {
        const isOutlier = showOutlier && idx === pts.length - 1;
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(isOutlier ? 0.15 : 0.11, 16, 16),
          new THREE.MeshStandardMaterial({ color: isOutlier ? CORAL : SLATE_DARK }),
        );
        sphere.position.set(toX(p.x), toY(p.y), 0);
        root.add(sphere);

        if (mode === 0) {
          // Residual square e_i^2
          const yHat = fit.a + fit.b * p.x;
          const y1 = toY(p.y);
          const y2 = toY(yHat);
          const side = Math.max(0.05, Math.abs(y1 - y2));
          const sq = new THREE.Mesh(
            new THREE.PlaneGeometry(side, side),
            new THREE.MeshBasicMaterial({
              color: isOutlier ? CORAL : VIOLET_LIGHT,
              transparent: true,
              opacity: isOutlier ? 0.55 : 0.32,
              side: THREE.DoubleSide,
            }),
          );
          sq.position.set(toX(p.x) + side / 2, (y1 + y2) / 2, -0.02);
          root.add(sq);
          root.add(makeSolidLine([new THREE.Vector3(toX(p.x), y1, 0), new THREE.Vector3(toX(p.x), y2, 0)], CORAL));
        }
      });

      // Fitted OLS line
      const linePts = [
        new THREE.Vector3(toX(1.6), toY(fit.a + fit.b * 1.6), 0),
        new THREE.Vector3(toX(8.0), toY(fit.a + fit.b * 8.0), 0),
      ];
      root.add(makeTubeCurve(linePts, VIOLET, 0.055));

      if (mode === 2) {
        // Trumpet CI & PI bands
        const conf = params.confLevel ?? 98;
        const alpha = 1 - conf / 100;
        const tCrit = studentTInvUpper(alpha / 2, Math.max(1, fit.n - 2));
        const x0 = params.x0 ?? 4.8;
        const ciU: THREE.Vector3[] = [], ciL: THREE.Vector3[] = [];
        const piU: THREE.Vector3[] = [], piL: THREE.Vector3[] = [];
        for (let i = 0; i <= 40; i++) {
          const x = 1.6 + (i / 40) * 6.4;
          const yh = fit.a + fit.b * x;
          const lev = 1 / fit.n + ((x - fit.xBar) ** 2) / fit.sxx;
          const ci = tCrit * fit.s * Math.sqrt(lev);
          const pi = tCrit * fit.s * Math.sqrt(1 + lev);
          ciU.push(new THREE.Vector3(toX(x), toY(yh + ci), 0.04));
          ciL.push(new THREE.Vector3(toX(x), toY(yh - ci), 0.04));
          piU.push(new THREE.Vector3(toX(x), toY(yh + pi), -0.04));
          piL.push(new THREE.Vector3(toX(x), toY(yh - pi), -0.04));
        }
        root.add(makeTubeCurve(ciU, EMERALD, 0.032));
        root.add(makeTubeCurve(ciL, EMERALD, 0.032));
        root.add(makeTubeCurve(piU, AMBER, 0.032));
        root.add(makeTubeCurve(piL, AMBER, 0.032));
        const yh0 = fit.a + fit.b * x0;
        root.add(makeDashedLine([new THREE.Vector3(toX(x0), 0, 0), new THREE.Vector3(toX(x0), toY(yh0), 0)], SKY));
      }

      const lbl = makeTextSprite(
        `ŷ = ${fit.a.toFixed(1)} ${fit.b >= 0 ? '+' : ''}${fit.b.toFixed(2)}x | R² = ${(fit.r2 * 100).toFixed(1)}%`,
        '#6D28D9',
        0.35,
      );
      lbl.position.set(0, 3.35, 0);
      root.add(lbl);
      return root;
    }

    default:
      return null;
  }
}
