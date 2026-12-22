import * as THREE from 'three';
import { Vec3 } from '../lib/mathEngine';

/**
 * Right-handed mapping for textbook 3D math coordinates (x, y, z with z UP)
 * into Three.js world space (X right, Y up, Z toward viewer).
 * det([[0,1,0],[0,0,1],[1,0,0]]) = +1.
 */
export function m2w(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(y, z, x);
}

export function m2wVec(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v[1], v[2], v[0]);
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial & { map?: THREE.Texture | null };
        if (std.map) std.map.dispose();
        mat.dispose();
      });
    }
  });
}

export function makeTextSprite(
  text: string,
  color = '#0F172A',
  scale = 0.45,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 56;
  const fontSpec = `600 ${fontSize}px "IBM Plex Mono", "Plus Jakarta Sans", sans-serif`;

  let textW = 140;
  if (ctx) {
    ctx.font = fontSpec;
    textW = Math.max(96, Math.ceil(ctx.measureText(text).width));
  }
  const padX = 40;
  canvas.width = Math.min(1024, textW + padX * 2);
  canvas.height = 104;

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Crisp soft halo for legibility over lines on Retina screens
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(scale * aspect, scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export function makeVectorArrow(
  origin: THREE.Vector3,
  end: THREE.Vector3,
  colorHex: string | number,
  radius = 0.042,
  headLength = 0.24,
  headRadius = 0.11,
  label?: string,
): THREE.Group {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(end, origin);
  const len = dir.length();
  if (len < 0.02) return group;

  const actualHeadLen = Math.min(headLength, len * 0.42);
  const shaftLen = Math.max(0.01, len - actualHeadLen);
  const unit = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    unit,
  );

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.25,
  });

  const shaftGeo = new THREE.CylinderGeometry(radius, radius, shaftLen, 16);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.position.copy(origin).addScaledVector(unit, shaftLen * 0.5);
  shaft.quaternion.copy(quat);
  shaft.castShadow = true;
  group.add(shaft);

  const headGeo = new THREE.ConeGeometry(headRadius, actualHeadLen, 20);
  const head = new THREE.Mesh(headGeo, mat);
  head.position.copy(origin).addScaledVector(unit, shaftLen + actualHeadLen * 0.5);
  head.quaternion.copy(quat);
  head.castShadow = true;
  group.add(head);

  if (label) {
    shaft.userData.hoverLabel = label;
    head.userData.hoverLabel = label;
    group.userData.hoverLabel = label;
    const sprite = makeTextSprite(
      label,
      typeof colorHex === 'string' ? colorHex : `#${colorHex.toString(16).padStart(6, '0')}`,
      0.38,
    );
    sprite.position.copy(end).addScaledVector(unit, 0.32);
    group.add(sprite);
  }

  return group;
}

export function makeDashedLine(
  points: THREE.Vector3[],
  colorHex: string | number,
  dashSize = 0.1,
  gapSize = 0.07,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize,
    gapSize,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

export function makeSolidLine(
  points: THREE.Vector3[],
  colorHex: string | number,
  opacity = 1,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: opacity < 1,
    opacity,
  });
  return new THREE.Line(geo, mat);
}

export function makeTubeCurve(
  points: THREE.Vector3[],
  colorHex: string | number,
  radius = 0.045,
): THREE.Mesh {
  const validPts: THREE.Vector3[] = [];
  for (const pt of points) {
    if (
      pt &&
      Number.isFinite(pt.x) &&
      Number.isFinite(pt.y) &&
      Number.isFinite(pt.z)
    ) {
      if (
        validPts.length === 0 ||
        pt.distanceToSquared(validPts[validPts.length - 1]) > 1e-8
      ) {
        validPts.push(pt);
      }
    }
  }
  if (validPts.length < 2) {
    return new THREE.Mesh();
  }
  const curve = new THREE.CatmullRomCurve3(validPts);
  const geo = new THREE.TubeGeometry(curve, Math.max(48, validPts.length * 2), radius, 12, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.38,
    metalness: 0.18,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

export function makeCoordinateAxes(
  size = 2.8,
  mode: 'xyz-up' | 'xy-2d' = 'xyz-up',
  showGrid = true,
): THREE.Group {
  const group = new THREE.Group();

  if (showGrid) {
    const gridGeo = new THREE.PlaneGeometry(size * 2.5, size * 2.5, 1, 1);
    const gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMinor: { value: new THREE.Color('#CBD5E1') },
        uMajor: { value: new THREE.Color('#94A3B8') },
        uCells: { value: 14.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uMinor;
        uniform vec3 uMajor;
        uniform float uCells;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * uCells;
          vec2 fw = max(fwidth(p), vec2(0.001));
          vec2 minor = abs(fract(p - 0.5) - 0.5) / fw;
          float lMinor = 1.0 - min(min(minor.x, minor.y), 1.0);
          vec2 major = abs(fract(p * 0.5 - 0.5) - 0.5) / max(fwidth(p * 0.5), vec2(0.001));
          float lMajor = 1.0 - min(min(major.x, major.y), 1.0);
          float dist = length(vUv - 0.5) * 2.0;
          float fade = smoothstep(1.0, 0.22, dist);
          float alpha = max(lMinor * 0.45, lMajor * 0.72) * fade;
          if (alpha < 0.015) discard;
          vec3 col = mix(uMinor, uMajor, lMajor);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const floorGrid = new THREE.Mesh(gridGeo, gridMat);
    if (mode !== 'xy-2d') {
      floorGrid.rotation.x = -Math.PI / 2;
      floorGrid.position.y = -0.006;
    } else {
      floorGrid.position.z = -0.04;
    }
    group.add(floorGrid);
  }

  const axisColor = 0x475569;
  const lineMat = new THREE.LineBasicMaterial({ color: axisColor });

  if (mode === 'xyz-up') {
    // x axis -> world Z
    const xGeo = new THREE.BufferGeometry().setFromPoints([m2w(-size, 0, 0), m2w(size, 0, 0)]);
    group.add(new THREE.Line(xGeo, lineMat));
    const xLbl = makeTextSprite('x', '#334155', 0.42);
    xLbl.position.copy(m2w(size + 0.28, 0, 0));
    group.add(xLbl);

    // y axis -> world X
    const yGeo = new THREE.BufferGeometry().setFromPoints([m2w(0, -size, 0), m2w(0, size, 0)]);
    group.add(new THREE.Line(yGeo, lineMat));
    const yLbl = makeTextSprite('y', '#334155', 0.42);
    yLbl.position.copy(m2w(0, size + 0.28, 0));
    group.add(yLbl);

    // z axis -> world Y (UP)
    const zGeo = new THREE.BufferGeometry().setFromPoints([m2w(0, 0, -size * 0.6), m2w(0, 0, size)]);
    group.add(new THREE.Line(zGeo, lineMat));
    const zLbl = makeTextSprite('z', '#0F172A', 0.42);
    zLbl.position.copy(m2w(0, 0, size + 0.3));
    group.add(zLbl);
  } else {
    // Single-variable calculus: X right, Y up
    const xGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-size, 0, 0),
      new THREE.Vector3(size, 0, 0),
    ]);
    group.add(new THREE.Line(xGeo, lineMat));
    const xLbl = makeTextSprite('x', '#334155', 0.42);
    xLbl.position.set(size + 0.28, 0.08, 0);
    group.add(xLbl);

    const yGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -size * 0.75, 0),
      new THREE.Vector3(0, size * 0.9, 0),
    ]);
    group.add(new THREE.Line(yGeo, lineMat));
    const yLbl = makeTextSprite('y', '#0F172A', 0.42);
    yLbl.position.set(0.18, size * 0.9 + 0.25, 0);
    group.add(yLbl);
  }

  // Subtle origin sphere
  const origin = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 }),
  );
  group.add(origin);

  return group;
}

/**
 * Refined scientific color ramp: Deep Slate Blue -> Teal -> Warm Ochre Amber.
 */
export function heightColor(t: number): THREE.Color {
  const u = Math.max(0, Math.min(1, t));
  const c = new THREE.Color();
  if (u < 0.35) {
    c.lerpColors(new THREE.Color('#1E3A8A'), new THREE.Color('#0284C7'), u / 0.35);
  } else if (u < 0.65) {
    c.lerpColors(new THREE.Color('#0284C7'), new THREE.Color('#0D9488'), (u - 0.35) / 0.3);
  } else {
    c.lerpColors(new THREE.Color('#0D9488'), new THREE.Color('#D97706'), (u - 0.65) / 0.35);
  }
  return c;
}

export function makeSurfaceMesh(
  fn: (x: number, y: number) => number,
  range = 2.4,
  segments = 56,
  opacity = 0.94,
  wireOverlay = true,
): { group: THREE.Group; minZ: number; maxZ: number } {
  const group = new THREE.Group();
  const geo = new THREE.BufferGeometry();
  const verts = (segments + 1) * (segments + 1);
  const positions = new Float32Array(verts * 3);
  const colors = new Float32Array(verts * 3);
  const zs: number[] = [];

  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i <= segments; i++) {
    const x = -range + (i / segments) * (2 * range);
    for (let j = 0; j <= segments; j++) {
      const y = -range + (j / segments) * (2 * range);
      const z = Math.max(-2.6, Math.min(2.8, fn(x, y)));
      zs.push(z);
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  }

  const span = Math.max(0.01, maxZ - minZ);
  let ptr = 0;
  for (let i = 0; i <= segments; i++) {
    const x = -range + (i / segments) * (2 * range);
    for (let j = 0; j <= segments; j++) {
      const y = -range + (j / segments) * (2 * range);
      const z = zs[ptr];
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

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.08,
    side: THREE.DoubleSide,
    transparent: opacity < 0.99,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  group.add(mesh);

  if (wireOverlay) {
    // Subtle drafted coordinate grid lines on surface
    const stepLines = 8;
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
    });
    for (let k = 0; k <= stepLines; k++) {
      const x = -range + (k / stepLines) * (2 * range);
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= segments; j++) {
        const y = -range + (j / segments) * (2 * range);
        const z = Math.max(-2.6, Math.min(2.8, fn(x, y))) + 0.008;
        pts.push(m2w(x, y, z));
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    }
    for (let k = 0; k <= stepLines; k++) {
      const y = -range + (k / stepLines) * (2 * range);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i++) {
        const x = -range + (i / segments) * (2 * range);
        const z = Math.max(-2.6, Math.min(2.8, fn(x, y))) + 0.008;
        pts.push(m2w(x, y, z));
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    }
  }

  return { group, minZ, maxZ };
}

/**
 * Marching-squares contour segments for f(x,y) = level, drawn at height `drawZ`.
 */
export function makeContourSegments(
  fn: (x: number, y: number) => number,
  level: number,
  drawZ: number,
  range = 2.4,
  res = 42,
  colorHex: string | number = 0x059669,
): THREE.LineSegments {
  const segPts: number[] = [];
  const step = (2 * range) / res;

  const interp = (x1: number, y1: number, v1: number, x2: number, y2: number, v2: number) => {
    const dv = v2 - v1;
    const t = Math.abs(dv) < 1e-8 ? 0.5 : (level - v1) / dv;
    return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)] as const;
  };

  for (let i = 0; i < res; i++) {
    const x0 = -range + i * step;
    const x1 = x0 + step;
    for (let j = 0; j < res; j++) {
      const y0 = -range + j * step;
      const y1 = y0 + step;

      const v00 = fn(x0, y0) - level;
      const v10 = fn(x1, y0) - level;
      const v11 = fn(x1, y1) - level;
      const v01 = fn(x0, y1) - level;

      const crossings: [number, number][] = [];
      if (v00 * v10 < 0) crossings.push([...interp(x0, y0, v00 + level, x1, y0, v10 + level)]);
      if (v10 * v11 < 0) crossings.push([...interp(x1, y0, v10 + level, x1, y1, v11 + level)]);
      if (v11 * v01 < 0) crossings.push([...interp(x1, y1, v11 + level, x0, y1, v01 + level)]);
      if (v01 * v00 < 0) crossings.push([...interp(x0, y1, v01 + level, x0, y0, v00 + level)]);

      if (crossings.length >= 2) {
        const pA = m2w(crossings[0][0], crossings[0][1], drawZ);
        const pB = m2w(crossings[1][0], crossings[1][1], drawZ);
        segPts.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
        if (crossings.length === 4) {
          const pC = m2w(crossings[2][0], crossings[2][1], drawZ);
          const pD = m2w(crossings[3][0], crossings[3][1], drawZ);
          segPts.push(pC.x, pC.y, pC.z, pD.x, pD.y, pD.z);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(segPts, 3));
  const mat = new THREE.LineBasicMaterial({ color: colorHex });
  return new THREE.LineSegments(geo, mat);
}

export function makeParallelepiped(
  c1: Vec3,
  c2: Vec3,
  c3: Vec3,
  fillColor: number,
  edgeColor: number,
  opacity = 0.28,
): THREE.Group {
  const group = new THREE.Group();
  const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const p = [
    m2w(0, 0, 0),
    m2w(...c1),
    m2w(...c2),
    m2w(...add(c1, c2)),
    m2w(...c3),
    m2w(...add(c1, c3)),
    m2w(...add(c2, c3)),
    m2w(...add(add(c1, c2), c3)),
  ];

  // 12 triangles (6 faces)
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

  const mat = new THREE.MeshStandardMaterial({
    color: fillColor,
    transparent: true,
    opacity,
    roughness: 0.25,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(geo, mat));

  const edges = [
    [0, 1], [0, 2], [0, 4],
    [1, 3], [1, 5],
    [2, 3], [2, 6],
    [4, 5], [4, 6],
    [3, 7], [5, 7], [6, 7],
  ];
  const linePts: number[] = [];
  for (const [a, b] of edges) {
    linePts.push(p[a].x, p[a].y, p[a].z, p[b].x, p[b].y, p[b].z);
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  group.add(new THREE.LineSegments(eGeo, new THREE.LineBasicMaterial({ color: edgeColor })));

  return group;
}
