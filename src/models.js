import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const HALF = Math.PI / 2;

// 색을 입힌 도형 조각 하나
function put(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (g.index) g = g.toNonIndexed();
  g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const box = (c, w, h, d, ...p) => put(new THREE.BoxGeometry(w, h, d), c, ...p);
const rbox = (c, w, h, d, r, ...p) => put(new RoundedBoxGeometry(w, h, d, 2, r), c, ...p);
const cyl = (c, r1, r2, h, ...p) => put(new THREE.CylinderGeometry(r1, r2, h, 14), c, ...p);
const ball = (c, r, ...p) => put(new THREE.SphereGeometry(r, 16, 12), c, ...p);
const cone = (c, r, h, s, ...p) => put(new THREE.ConeGeometry(r, h, s), c, ...p);
const torus = (c, r, t, arc, ...p) => put(new THREE.TorusGeometry(r, t, 8, 20, arc), c, ...p);
const merge = (parts) => mergeGeometries(parts);

export function mesh(parts) {
  const m = new THREE.Mesh(merge(parts), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

const PAPER = 0xffffff, INK = 0x3b4a63, WOOD = 0xc98d55, STEEL = 0xa9b7c6, RED = 0xe0392f;

// ───────── 삼킬 수 있는 것들 ─────────
// size: 이 크기 단계부터 삼킬 수 있음 / r: 충돌 반지름 / xp: 성장 점수 / n: 배치 개수
export const ITEMS = [
  { id: 'paper', name: '서류', size: 1, r: 0.55, xp: 1, n: 120, geo: () => merge([
    box(PAPER, 0.8, 0.07, 1.05, 0, 0.06, 0, 0, 0.12), box(PAPER, 0.8, 0.07, 1.05, 0, 0.14, 0),
    ...[-0.28, -0.1, 0.08].map((z) => box(INK, 0.52, 0.02, 0.06, 0, 0.185, z)), box(RED, 0.2, 0.02, 0.2, 0.2, 0.185, 0.33)]) },
  { id: 'passport', name: '여권', size: 1, r: 0.5, xp: 1, n: 50, geo: () => merge([
    rbox(0x1f3f8f, 0.68, 0.16, 0.92, 0.05, 0, 0.12), cyl(0xf3c548, 0.17, 0.17, 0.03, 0, 0.21, -0.08), box(0xf3c548, 0.36, 0.03, 0.07, 0, 0.21, 0.26)]) },
  { id: 'coffee', name: '커피', size: 1, r: 0.45, xp: 1, n: 50, geo: () => merge([
    cyl(PAPER, 0.3, 0.22, 0.7, 0, 0.36), cyl(0xb5713d, 0.29, 0.255, 0.28, 0, 0.36), cyl(0x4c3a34, 0.33, 0.33, 0.1, 0, 0.75)]) },
  { id: 'stamp', name: '도장', size: 1, r: 0.45, xp: 1, n: 40, geo: () => merge([
    cyl(0x9c3b22, 0.16, 0.22, 0.5, 0, 0.42), ball(0x9c3b22, 0.2, 0, 0.74), cyl(RED, 0.27, 0.27, 0.14, 0, 0.08)]) },

  { id: 'pile', name: '서류 더미', size: 2, r: 0.85, xp: 3, n: 60, geo: () => merge([
    ...[0, 1, 2, 3, 4].map((i) => box(i % 2 ? 0xdfe7f0 : PAPER, 1.15, 0.2, 1.45, 0, 0.12 + i * 0.21, 0, 0, ((i * 7) % 5 - 2) * 0.07)), box(0xf7d64a, 0.4, 0.05, 0.4, 0.2, 1.1, 0.3)]) },
  { id: 'phone', name: '전화기', size: 2, r: 0.8, xp: 3, n: 30, geo: () => merge([
    rbox(0x46546e, 1.2, 0.35, 1.1, 0.1, 0, 0.2), rbox(0x2e3950, 0.36, 0.26, 1.2, 0.1, -0.36, 0.48),
    ...[0, 1, 2, 3, 4, 5].map((i) => box(PAPER, 0.14, 0.08, 0.14, 0.08 + (i % 2) * 0.26, 0.4, -0.28 + Math.floor(i / 2) * 0.26))]) },
  { id: 'parcel', name: '국제우편', size: 2, r: 0.85, xp: 3, n: 45, geo: () => merge([
    box(0xc99a63, 1.25, 0.9, 1.1, 0, 0.46), box(0xeed9ad, 0.26, 0.92, 1.12, 0, 0.47), box(PAPER, 0.4, 0.3, 0.03, 0.36, 0.52, 0.56), box(RED, 0.4, 0.07, 0.04, 0.36, 0.63, 0.56)]) },
  { id: 'globe', name: '지구본', size: 2, r: 0.75, xp: 4, n: 26, geo: () => merge([
    cyl(WOOD, 0.4, 0.48, 0.14, 0, 0.08), cyl(0xe3b34a, 0.06, 0.06, 0.4, 0, 0.3), ball(0x3f9bd8, 0.55, 0, 1.02),
    ball(0x5fbf6b, 0.3, 0.27, 1.2, 0.2), ball(0x5fbf6b, 0.27, -0.26, 0.93, 0.28), ball(0x5fbf6b, 0.28, -0.15, 1.2, -0.28), torus(0xe3b34a, 0.65, 0.045, Math.PI, 0, 1.02, 0, 0, 0, -HALF)]) },

  { id: 'chair', name: '사무용 의자', size: 3, r: 1.1, xp: 8, n: 42, geo: () => merge([
    box(0x39445a, 1.5, 0.12, 0.22, 0, 0.14), box(0x39445a, 0.22, 0.12, 1.5, 0, 0.14), cyl(STEEL, 0.1, 0.1, 0.8, 0, 0.55),
    rbox(0xef7b45, 1.4, 0.3, 1.3, 0.12, 0, 1.02), rbox(0xef7b45, 1.3, 1.35, 0.26, 0.12, 0, 1.85, -0.6)]) },
  { id: 'suitcase', name: '유학생 캐리어', size: 3, r: 1.05, xp: 8, n: 34, geo: () => merge([
    rbox(0xe65a7a, 1.35, 1.8, 0.75, 0.18, 0, 1.08), ...[-0.4, 0, 0.4].map((x) => box(0xb93f5e, 0.08, 1.5, 0.8, x, 1.08)),
    box(STEEL, 0.07, 0.6, 0.07, -0.32, 2.2), box(STEEL, 0.07, 0.6, 0.07, 0.32, 2.2), box(0x39445a, 0.75, 0.12, 0.14, 0, 2.5),
    ball(0x39445a, 0.13, -0.5, 0.12), ball(0x39445a, 0.13, 0.5, 0.12)]) },
  { id: 'plant', name: '화분', size: 3, r: 1, xp: 8, n: 38, geo: () => merge([
    cyl(0xf3eee6, 0.65, 0.48, 0.95, 0, 0.48), cyl(0x5b4030, 0.58, 0.58, 0.05, 0, 0.96),
    ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return cone(i % 2 ? 0x3fa25b : 0x55bd6d, 0.3, 1.6, 6, Math.cos(a) * 0.4, 1.65, Math.sin(a) * 0.4, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); }), cone(0x55bd6d, 0.32, 1.9, 6, 0, 1.95)]) },

  { id: 'desk', name: '책상', size: 4, r: 2, xp: 20, n: 34, geo: () => merge([
    box(WOOD, 3.6, 0.2, 1.9, 0, 1.6), box(0xf3f5f8, 0.9, 1.5, 1.6, 1.2, 0.76), box(STEEL, 0.14, 1.5, 1.6, -1.65, 0.76),
    ...[0.35, 0.8, 1.25].map((y) => box(STEEL, 0.4, 0.07, 0.05, 1.2, y, 0.82)),
    box(0x2e3950, 1.5, 0.95, 0.1, -0.3, 2.45, -0.35), box(0x7fd0ee, 1.36, 0.8, 0.03, -0.3, 2.46, -0.28), box(0x2e3950, 0.14, 0.4, 0.14, -0.3, 1.85, -0.4), box(PAPER, 1.1, 0.07, 0.4, -0.3, 1.74, 0.4), box(PAPER, 0.6, 0.12, 0.8, 1.1, 1.76, 0.2)]) },
  { id: 'copier', name: '복합기', size: 4, r: 1.6, xp: 20, n: 20, geo: () => merge([
    rbox(0xe8edf2, 2.3, 1.9, 1.8, 0.12, 0, 0.98), rbox(0x55647c, 2.35, 0.5, 1.85, 0.1, 0, 2.12), box(0x2e3950, 1.7, 0.1, 0.05, 0, 1.4, 0.91), box(0x2e3950, 1.7, 0.1, 0.05, 0, 0.8, 0.91),
    box(PAPER, 1.2, 0.06, 0.6, 0, 1.45, 1.1), box(0x6fe0a0, 0.6, 0.08, 0.35, 0.6, 2.4, 0.55), box(0xc9d3de, 1.4, 0.12, 0.9, -0.3, 2.43, -0.2)]) },
  { id: 'cooler', name: '정수기', size: 4, r: 1.2, xp: 16, n: 16, geo: () => merge([
    rbox(PAPER, 1.3, 2.3, 1.2, 0.12, 0, 1.18), cyl(0x6cc6ef, 0.52, 0.52, 1.1, 0, 2.95), cyl(0x6cc6ef, 0.25, 0.5, 0.25, 0, 2.38), box(0x46546e, 0.8, 0.6, 0.06, 0, 1.6, 0.6), box(RED, 0.16, 0.16, 0.12, -0.2, 1.7, 0.64), box(0x3f9bd8, 0.16, 0.16, 0.12, 0.2, 1.7, 0.64)]) },

  { id: 'cabinet', name: '서류 캐비닛', size: 5, r: 2.2, xp: 45, n: 22, geo: () => merge([
    box(0x7f92a8, 3.4, 4, 1.7, 0, 2), ...[0, 1, 2].flatMap((i) => [-0.82, 0.82].flatMap((x) => [box(0x9fb1c5, 1.5, 1.15, 0.08, x, 0.72 + i * 1.28, 0.87), box(0xf4f6f8, 0.5, 0.1, 0.08, x, 0.95 + i * 1.28, 0.94)])), box(PAPER, 1.2, 0.4, 1, -0.6, 4.2)]) },
  { id: 'table', name: '회의 테이블', size: 5, r: 2.9, xp: 45, n: 12, geo: () => merge([
    rbox(0xb0713f, 6, 0.3, 2.8, 0.14, 0, 1.6), box(0x6d4526, 0.4, 1.5, 1.8, -2, 0.75), box(0x6d4526, 0.4, 1.5, 1.8, 2, 0.75),
    ...[-2, 0, 2].flatMap((x) => [box(PAPER, 0.7, 0.05, 0.9, x, 1.79, 0.7), box(PAPER, 0.7, 0.05, 0.9, x, 1.79, -0.7)]), cyl(0x4c3a34, 0.18, 0.15, 0.4, 0.8, 1.95), cyl(0x39445a, 0.4, 0.45, 0.16, -0.9, 1.83)]) },
  { id: 'vending', name: '자판기', size: 5, r: 1.9, xp: 45, n: 12, geo: () => merge([
    rbox(0xd9403a, 2.7, 4.4, 1.9, 0.15, 0, 2.2), box(0x22304a, 1.7, 2.7, 0.08, -0.35, 2.7, 0.94),
    ...[0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => cyl([0xf7d64a, 0x5fbf6b, 0x6cc6ef][(x + y) % 3], 0.18, 0.18, 0.55, -0.9 + x * 0.55, 1.9 + y * 0.8, 1))), box(0x22304a, 1.7, 0.45, 0.08, -0.35, 0.7, 0.94), box(0xf4f6f8, 0.4, 0.8, 0.08, 0.95, 2.6, 0.94)]) },

  { id: 'booth', name: '회의실', size: 6, r: 4, xp: 110, n: 9, burst: true, geo: () => merge([
    box(0x5a6b85, 6.6, 0.3, 6.6, 0, 0.15), ...[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([x, z]) => box(0xf4f6f8, 0.5, 5, 0.5, x, 2.6, z)),
    box(0x9fdcea, 5.6, 4.2, 0.15, 0, 2.4, -3), box(0x9fdcea, 0.15, 4.2, 5.6, -3, 2.4, 0), box(0x9fdcea, 0.15, 4.2, 5.6, 3, 2.4, 0), box(0x9fdcea, 2.6, 4.2, 0.15, -1.5, 2.4, 3), box(WOOD, 2.5, 4.2, 0.2, 1.5, 2.4, 3), ball(0xf3c548, 0.18, 0.6, 2.3, 3.15),
    rbox(0x3a54a4, 7.2, 0.7, 7.2, 0.2, 0, 5.35), rbox(RED, 4.2, 1.2, 0.3, 0.1, 0, 6.2, 3.2), box(PAPER, 3.2, 0.16, 0.05, 0, 6.4, 3.37), box(PAPER, 2.4, 0.16, 0.05, 0, 6.05, 3.37)]) },
  { id: 'bus', name: '셔틀버스', size: 6, r: 4, xp: 110, n: 5, geo: () => merge([
    rbox(0xf7c23c, 8.4, 3.4, 3.2, 0.4, 0, 2.3), box(0x2e4a6b, 7.4, 1.1, 3.26, -0.2, 2.9), box(0x2e4a6b, 0.1, 1.4, 2.7, 4.2, 2.8), box(PAPER, 8.42, 0.25, 3.24, 0, 1.6),
    ...[-2.7, 2.7].flatMap((x) => [1.45, -1.45].map((z) => cyl(0x2b2f3a, 0.75, 0.75, 0.5, x, 0.75, z, HALF)))]) },
];

// ───────── 사람 ─────────
export function person(L) {
  const g = new THREE.Group(), SKIN = 0xffd3b0;
  const body = [
    rbox(L.top, 1.05, 1.05, 0.75, 0.25, 0, 1.2), box(L.inner, 0.34, 0.7, 0.06, 0, 1.38, 0.36),
    rbox(L.bottom, 0.95, 0.4, 0.7, 0.15, 0, 0.72), cyl(L.bottom, 0.18, 0.17, 0.6, -0.24, 0.36), cyl(L.bottom, 0.18, 0.17, 0.6, 0.24, 0.36),
    rbox(0x2b2f3a, 0.36, 0.2, 0.55, 0.08, -0.24, 0.1, 0.08), rbox(0x2b2f3a, 0.36, 0.2, 0.55, 0.08, 0.24, 0.1, 0.08),
  ];
  if (L.tie) body.push(box(L.tie, 0.14, 0.62, 0.05, 0, 1.36, 0.41));
  else body.push(box(0xffffff, 0.3, 0.22, 0.05, 0.28, 1.12, 0.39), box(0x3f9bd8, 0.3, 0.07, 0.06, 0.28, 1.2, 0.39)); // 사원증
  g.add(mesh(body));

  const H = 2.35, c = L.hairColor;
  const head = [ball(SKIN, 0.78, 0, H), ball(SKIN, 0.15, -0.77, H - 0.05), ball(SKIN, 0.15, 0.77, H - 0.05), ball(0xf5b48e, 0.09, 0, H - 0.1, 0.77)];
  for (const x of [-0.29, 0.29]) {
    const e = ball(0x23202a, 0.115, x, H + 0.03, 0.7); head.push(e, ball(0xffffff, 0.04, x + 0.03, H + 0.08, 0.8), ball(0xff9d8f, 0.12, x * 1.65, H - 0.2, 0.57));
  }
  if (L.brows) head.push(box(c, 0.36, 0.1, 0.08, -0.3, H + 0.24, 0.74, 0, 0, -0.35), box(c, 0.36, 0.1, 0.08, 0.3, H + 0.24, 0.74, 0, 0, 0.35), box(0x7a2f2a, 0.3, 0.07, 0.06, 0, H - 0.36, 0.7));
  else head.push(torus(0x9a3f38, 0.15, 0.035, Math.PI, 0, H - 0.27, 0.71, 0, 0, Math.PI));
  if (L.glasses) head.push(torus(0x2b2f3a, 0.2, 0.035, 7, -0.29, H + 0.03, 0.8), torus(0x2b2f3a, 0.2, 0.035, 7, 0.29, H + 0.03, 0.8), box(0x2b2f3a, 0.2, 0.04, 0.04, 0, H + 0.06, 0.82));

  const cap = (r, y, z, sy = 1) => { const s = new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); s.scale(1, sy, 1); return put(s, c, 0, y, z, -0.38); };
  if (L.hair === 'bob') head.push(cap(0.87, H + 0.06, -0.05), rbox(c, 1.72, 1.15, 0.95, 0.4, 0, H - 0.12, -0.42), rbox(c, 0.3, 1.05, 0.7, 0.14, -0.78, H - 0.15, 0.05), rbox(c, 0.3, 1.05, 0.7, 0.14, 0.78, H - 0.15, 0.05), rbox(c, 0.95, 0.26, 0.3, 0.12, -0.18, H + 0.5, 0.6, 0, 0, 0.12), rbox(c, 0.5, 0.26, 0.3, 0.12, 0.42, H + 0.48, 0.58, 0, 0, -0.35));
  if (L.hair === 'ponytail') head.push(cap(0.87, H + 0.06, -0.05), ball(c, 0.72, 0, H - 0.02, -0.25), rbox(c, 1.15, 0.24, 0.3, 0.11, 0, H + 0.52, 0.58), torus(0xff7f9a, 0.2, 0.08, 7, 0, H + 0.62, -0.72, 0.6), ball(c, 0.36, 0, H + 0.6, -0.98), ball(c, 0.33, 0, H + 0.2, -1.2), ball(c, 0.25, 0, H - 0.2, -1.24), ball(c, 0.14, 0, H - 0.48, -1.2));
  if (L.hair === 'slick') head.push(cap(0.86, H + 0.1, -0.08, 1.05), rbox(c, 1.0, 0.3, 0.5, 0.14, 0.1, H + 0.68, 0.3, 0, 0, -0.1));
  if (L.hair === 'side') head.push(ball(c, 0.36, -0.68, H + 0.12, -0.18), ball(c, 0.36, 0.68, H + 0.12, -0.18), ball(c, 0.62, 0, H - 0.02, -0.35), rbox(c, 0.7, 0.14, 0.4, 0.06, 0, H + 0.75, 0.05, 0.1));
  const headM = mesh(head); g.add(headM);

  g.arms = [-1, 1].map((s) => {
    const a = mesh([cyl(L.top, 0.17, 0.15, 0.7, 0, -0.32), ball(SKIN, 0.17, 0, -0.74)]);
    a.position.set(s * 0.62, 1.55, 0); a.rotation.z = s * 0.35; g.add(a); return a;
  });
  g.head = headM;
  return g;
}

// ───────── 주인공이 타는 파쇄기 ─────────
export function shredder() {
  const g = new THREE.Group(), B = 0x16a085, D = 0x0f7a66, teeth = [];
  for (let i = 0; i < 6; i++) teeth.push(cone(0xffffff, 0.13, 0.32, 4, -0.68 + i * 0.27, 1.3, 0.7));
  for (let i = 0; i < 4; i++) for (const x of [-0.78, 0.78]) teeth.push(cone(0xffffff, 0.12, 0.28, 4, x, 1.28, 0.4 - i * 0.27));
  g.base = mesh([
    rbox(B, 1.9, 1, 1.7, 0.18, 0, 0.7), box(0x3a1020, 1.5, 0.06, 1.3, 0, 1.19), ...teeth,
    box(D, 1.5, 0.1, 0.06, 0, 0.48, 0.86), box(0xf3c548, 0.34, 0.16, 0.06, -0.5, 0.78, 0.86), ball(0xff5a4a, 0.09, 0.55, 0.78, 0.86), ball(0x6fe0a0, 0.09, 0.3, 0.78, 0.86),
    rbox(0x0f7a66, 1.25, 0.5, 0.75, 0.15, 0, 1.25, -0.72),
    ...[[-0.8, 0.55], [0.8, 0.55], [-0.8, -0.55], [0.8, -0.55]].map(([x, z]) => cyl(0x2b2f3a, 0.24, 0.24, 0.2, x, 0.22, z, 0, 0, HALF)),
  ]);
  const up = [];
  for (let i = 0; i < 5; i++) up.push(cone(0xffffff, 0.12, 0.28, 4, -0.54 + i * 0.27, -0.05, 1.22, Math.PI));
  g.lid = mesh([rbox(B, 1.95, 0.36, 1.45, 0.16, 0, 0.2, 0.68), ...up,
    ...[-0.45, 0.45].flatMap((x) => [ball(0xffffff, 0.3, x, 0.46, 1.05), ball(0x23202a, 0.15, x * 0.92, 0.5, 1.28), box(D, 0.6, 0.14, 0.2, x, 0.73, 1.12, 0, 0, x > 0 ? 0.32 : -0.32)])]);
  g.lid.position.set(0, 1.26, -0.5);
  g.add(g.base, g.lid);
  return g;
}

export function cart() { // 처장이 타는 의전차
  return mesh([rbox(0x23262f, 3, 0.9, 4.4, 0.25, 0, 0.95), rbox(0x23262f, 2.7, 0.7, 1.4, 0.2, 0, 1.4, 1.2), box(0xf3c548, 3.04, 0.1, 4.42, 0, 0.8),
    ball(0xfff3b0, 0.26, -1, 1.05, 2.15), ball(0xfff3b0, 0.26, 1, 1.05, 2.15), cyl(STEEL, 0.03, 0.03, 1.2, -1.2, 2.2, 1.7), box(RED, 0.05, 0.4, 0.6, -1.2, 2.6, 1.4),
    ...[[-1.4, 1.4], [1.4, 1.4], [-1.4, -1.4], [1.4, -1.4]].map(([x, z]) => cyl(0x15161b, 0.55, 0.55, 0.4, x, 0.55, z, 0, 0, HALF))]);
}
export function angryMail() {
  return mesh([rbox(0xfff6e6, 1.7, 1.15, 0.5, 0.1, 0, 1.1), box(0xd9402f, 1.15, 0.1, 0.06, -0.42, 1.36, 0.26, 0, 0, -0.55), box(0xd9402f, 1.15, 0.1, 0.06, 0.42, 1.36, 0.26, 0, 0, 0.55),
    ball(0x23202a, 0.12, -0.3, 1.05, 0.27), ball(0x23202a, 0.12, 0.3, 1.05, 0.27), box(0x23202a, 0.34, 0.08, 0.05, -0.32, 1.25, 0.29, 0, 0, -0.4), box(0x23202a, 0.34, 0.08, 0.05, 0.32, 1.25, 0.29, 0, 0, 0.4), box(0x23202a, 0.3, 0.09, 0.05, 0, 0.78, 0.27),
    cyl(0x39445a, 0.08, 0.08, 0.5, -0.4, 0.3), cyl(0x39445a, 0.08, 0.08, 0.5, 0.4, 0.3), rbox(0xd9402f, 0.3, 0.16, 0.45, 0.06, -0.4, 0.08, 0.08), rbox(0xd9402f, 0.3, 0.16, 0.45, 0.06, 0.4, 0.08, 0.08), ball(0xff5a4a, 0.24, 0.8, 1.7, 0.1)]);
}
export function angryPhone() {
  return mesh([rbox(0xd9402f, 1.9, 1, 1.5, 0.25, 0, 0.55), cyl(0xffffff, 0.45, 0.45, 0.1, 0, 0.75, 0.75, HALF), rbox(0x8f2219, 2.5, 0.45, 0.6, 0.2, 0, 1.6), ball(0x8f2219, 0.4, -1, 1.4), ball(0x8f2219, 0.4, 1, 1.4),
    ball(0x23202a, 0.12, -0.2, 0.82, 0.83), ball(0x23202a, 0.12, 0.2, 0.82, 0.83), box(0x23202a, 0.24, 0.07, 0.05, 0, 0.58, 0.84)]);
}
export function giftBox() { // 비밀 결재함
  return mesh([rbox(0x8e5bd0, 1.3, 1.1, 1.3, 0.12, 0, 0.6), box(0xf7d64a, 0.28, 1.14, 1.34, 0, 0.6), box(0xf7d64a, 1.34, 1.14, 0.28, 0, 0.6), torus(0xf7d64a, 0.25, 0.09, 7, -0.24, 1.35), torus(0xf7d64a, 0.25, 0.09, 7, 0.24, 1.35)]);
}
export const shotGeo = {
  paper: () => merge([box(0xffffff, 0.9, 0.12, 1.15), box(RED, 0.6, 0.14, 0.12, 0, 0, -0.25, 0, 0.7), box(RED, 0.6, 0.14, 0.12, 0, 0, -0.25, 0, -0.7), box(RED, 0.6, 0.14, 0.1, 0, 0, 0.3)]),
  ring: () => merge([torus(0xffc23c, 0.6, 0.14, 7, 0, 0, 0, HALF), torus(0xd9402f, 0.3, 0.1, 7, 0, 0, 0, HALF)]),
  folder: () => merge([rbox(0x23262f, 1.1, 0.2, 1.4, 0.06), box(0xf7d64a, 0.7, 0.22, 0.4)]),
  bomb: () => merge([rbox(0x3a54a4, 1.8, 1.1, 1.8, 0.2), box(0xffffff, 1.4, 0.12, 0.05, 0, 0.18, 0.92), box(0xffffff, 1, 0.12, 0.05, 0, -0.12, 0.92)]),
};
