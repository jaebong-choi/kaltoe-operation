import * as THREE from 'three';
import { HEROES, BOSSES, LEVELS, GROW, COMBO_LINES } from './config.js';
import { ITEMS, mat, person, shredder, cart, angryMail, angryPhone, giftBox, shotGeo } from './models.js';
import { sfx, initAudio, toggleMute, startMusic, stopMusic, setTense } from './audio.js';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HALF = 72; // 사무실 반쪽 길이
const radius = (lv) => 0.95 * Math.pow(1.195, lv - 1);

// ───────── 장면 ─────────
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.shadowMap.enabled = true;
let ratio = Math.min(devicePixelRatio || 1, 2);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 1, 400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a94b0, 1.9), sun = new THREE.DirectionalLight(0xffffff, 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.06;
scene.add(hemi, sun, sun.target);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const tile = canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); });
tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
function floor(w, d, color, x, z, y) {
  const g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 8, uv.getY(i) * d / 8);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, map: tile })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m);
}
const ROOMS = [['비자 창구', 0x74b9b0], ['국제교류팀', 0x7fa8dc], ['처장실', 0xc4636a], ['문서고', 0xb59a7c], ['로비', 0xd9e0e8], ['회의실', 0x9a93d6], ['유학생지원팀', 0xe9b562], ['탕비실', 0x93c98a], ['셔틀 정류장', 0x9aa5b5]];
function buildFloor() {
  floor(400, 400, 0x5c7f95, 0, 0, -0.12); floor(HALF * 2, HALF * 2, 0xbfcad8, 0, 0, 0);
  ROOMS.forEach(([name, color], i) => {
    const x = (i % 3 - 1) * 48, z = (((i / 3) | 0) - 1) * 48;
    floor(40, 40, color, x, z, 0.02);
    const t = canvasTex(1024, 256, (g, w, h) => { g.font = '170px Jua'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(name, w / 2, h / 2, w - 20); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 6.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.62, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z + (i === 4 ? 9 : 0)); scene.add(m);
  });
  const wm = new THREE.MeshLambertMaterial({ color: 0xf3f6fa });
  for (const [x, z, w, d] of [[0, -HALF - 1, HALF * 2 + 4, 2], [0, HALF + 1, HALF * 2 + 4, 2], [-HALF - 1, 0, 2, HALF * 2], [HALF + 1, 0, 2, HALF * 2]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), wm); m.position.set(x, 1.5, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
}
function label(text, color = '#1d2b45') {
  const t = canvasTex(512, 128, (g, w, h) => {
    g.font = '66px Jua'; const tw = g.measureText(text).width + 56; g.fillStyle = color; g.beginPath(); g.roundRect((w - tw) / 2, 16, tw, 96, 48); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(4.4, 1.1, 1); s.renderOrder = 5; return s;
}

// ───────── 물건 ─────────
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const EXTRA = { paper: 90, coffee: 30 };
let items = [];
const kinds = ITEMS.map((t) => {
  const n = t.n + (EXTRA[t.id] || 0), im = new THREE.InstancedMesh(t.geo(), mat, n);
  im.castShadow = t.size > 1; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  return { ...t, im, cap: n };
});
const TOTAL = ITEMS.reduce((s, t) => s + t.n * t.xp, 0) * 2.4; // 새로 생기는 업무까지 포함한 목표량
function place(it) {
  const s = it.state === 2 ? 0 : it.s;
  Q.setFromAxisAngle(UP, it.rot); M.compose(V.set(it.x, it.y, it.z), Q, S.set(s, s, s)); it.t.im.setMatrixAt(it.i, M); it.t.im.instanceMatrix.needsUpdate = true;
}
function freeSpot(r, tries, ok) {
  for (let k = 0; k < tries; k++) {
    const p = { x: rand(-HALF + r + 1, HALF - r - 1), z: rand(-HALF + r + 1, HALF - r - 1) };
    if (ok && !ok(p)) continue;
    if (items.every((o) => o.state === 2 || Math.hypot(o.x - p.x, o.z - p.z) > (o.r + r) * 0.95 + 0.25)) return p;
  }
  return null;
}
function fillOffice() {
  items = [];
  for (const t of [...kinds].reverse()) for (let i = 0; i < t.cap; i++) {
    const it = { t, i, r: t.r, x: 0, z: 0, y: 0, rot: t.size >= 4 ? (Math.random() * 4 | 0) * Math.PI / 2 + rand(-0.12, 0.12) : rand(-0.9, 0.9), s: 1, state: 2, k: 0, vx: 0, vz: 0, vy: 0 };
    if (i < t.n) {
      // 시작 지점 근처에는 작은 물건만
      const p = freeSpot(t.r, 60, (p) => Math.hypot(p.x, p.z) > (t.size === 1 ? 3 : 6 + t.size * 4));
      if (p) { it.x = p.x; it.z = p.z; it.state = 0; }
    }
    items.push(it);
  }
  items.forEach(place);
}
function burst(x, z, n) { // 회의실이 터지면 서류가 쏟아짐
  for (const it of items) {
    if (!n) break;
    if (it.state !== 2 || !EXTRA[it.t.id]) continue;
    const a = rand(0, 7), v = rand(5, 15);
    Object.assign(it, { x, z, y: 3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(8, 15), state: 3, s: 1 }); n--;
  }
}

// ───────── 종이 조각 ─────────
const BITS = 260, bits = [], bitMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS);
bitMesh.frustumCulled = false; scene.add(bitMesh);
for (let i = 0; i < BITS; i++) { bits.push({ life: 0 }); bitMesh.setColorAt(i, new THREE.Color(pick([0xffffff, 0xffffff, 0xf7d64a, 0x7fd0ee, 0xff9d8f]))); bitMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); }
let bitAt = 0;
function shred(x, y, z, n, size = 1, dir = null) {
  while (n-- > 0) {
    const a = dir === null ? rand(0, 7) : dir + rand(-0.6, 0.6), v = rand(3, 9) * size;
    bits[bitAt = (bitAt + 1) % BITS] = { x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(4, 11) * Math.sqrt(size), life: rand(0.6, 1.2), s: size * rand(0.7, 1.4), r: rand(0, 7) };
  }
}
const E3 = new THREE.Euler();
function moveBits(dt) {
  bits.forEach((b, i) => {
    if (b.life <= 0) return;
    b.life -= dt; b.vy -= 22 * dt; b.x += b.vx * dt; b.y = Math.max(0.1, b.y + b.vy * dt); b.z += b.vz * dt; b.r += dt * 9;
    const s = b.life > 0 ? b.s * Math.min(1, b.life * 4) : 0;
    bitMesh.setMatrixAt(i, M.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E3.set(b.r, b.r * 0.7, 0)), S.set(s, s, s)));
  });
  bitMesh.instanceMatrix.needsUpdate = true;
}

// ───────── 상태 ─────────
let mode = 'menu', G = null, hero = 'hyeonju', level = 'normal', now = 0;
const P = { x: 0, z: 0, g: new THREE.Group(), body: shredder(), rider: null, face: 0.35 };
P.g.add(P.body); scene.add(P.g);
let mate = null;
const people = {}, tags = {};
let actors = []; // 이번 판에만 쓰는 적, 투사체, 상자
const pools = {};
const shotShape = Object.fromEntries(Object.entries(shotGeo).map(([k, f]) => [k, f()]));
const ringMat = new THREE.MeshBasicMaterial({ color: 0xe0392f, transparent: true, opacity: 0.45, depthWrite: false });
const ringGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const make = { mail: angryMail, phone: angryPhone, gift: giftBox, mark: () => new THREE.Mesh(ringGeo, ringMat), ...Object.fromEntries(Object.entries(shotShape).map(([k, g]) => [k, () => { const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; }])) };
function take(kind) { const m = (pools[kind] ||= []).pop() || make[kind](); m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0); scene.add(m); return m; }
function drop(a) { a.dead = true; if (a.kind) { scene.remove(a.m); pools[a.kind].push(a.m); } else scene.remove(a.m); if (a.mark) { scene.remove(a.mark); (pools.mark ||= []).push(a.mark); a.mark = null; } }

function dress() {
  for (const k in HEROES) { people[k].visible = false; people[k].removeFromParent(); }
  const r = people[hero]; r.visible = true; r.position.set(0, 1.0, -0.78); r.rotation.set(0, 0, 0); r.scale.setScalar(0.82); tags[hero].visible = false; P.g.add(r); P.rider = r;
  const other = Object.keys(HEROES).find((k) => k !== hero), m = people[other];
  m.visible = true; m.scale.setScalar(1); tags[other].visible = true; scene.add(m);
  mate = { id: other, m, x: P.x + 3.4, z: P.z - 0.6, face: -0.1, heal: 22, target: null, run: 0 };
}
function reset() {
  actors.forEach((a) => a.dead || drop(a)); actors = [];
  const L = LEVELS[level];
  G = { L, t: 0, lv: 1, xp: 0, eaten: 0, count: 0, score: 0, combo: 0, comboT: 0, best: 0, hp: L.hp, safe: 0, dash: 0, dashCd: 0, dx: 0, dz: 1, shake: 0, chomp: 0, spawn: 6, gift: 12, refill: 0, pow: null, powT: 0, vice: null, chief: null, stamps: [false, false], bump: 0, done: 0, R: radius(1) };
  P.x = P.z = 0; P.face = 0.35; dress(); fillOffice(); syncPlayer(0);
  $('cell1').innerHTML = $('cell2').innerHTML = ''; $('cell0').innerHTML = seal(HEROES[hero].name);
  $('bubble').hidden = $('bossbar').hidden = $('arrow').hidden = true; $('combo').textContent = $('power').textContent = '';
  hudHp(); setTense(false);
}
const seal = (t) => `<span class="seal">${t}</span>`;
const clockHour = () => 9 + 9 * Math.min(1, G.t / G.L.time);
const eatSize = () => G.lv + (G.dash > 0 ? 1 : 0) + (G.pow === 'big' ? 2 : 0);
const speed = () => (10 + G.lv * 1.1) * (G.pow === 'fast' ? 1.45 : 1);

// ───────── 화면 글자 ─────────
let toastT = 0;
function toast(s, sec = 2.4) { $('toast').textContent = s; $('toast').classList.add('on'); toastT = sec; }
function screen(x, y, z) { V.set(x, y, z).project(camera); return { x: (V.x + 1) / 2 * innerWidth, y: (1 - V.y) / 2 * innerHeight }; }
function pop(text, x, y, z, cls = '') {
  if ($('pops').childElementCount > 14) return;
  const p = screen(x, y, z), e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text;
  e.style.left = clamp(p.x, 70, innerWidth - 70) + 'px'; e.style.top = clamp(p.y, 90, innerHeight - 20) + 'px'; $('pops').append(e); setTimeout(() => e.remove(), 900);
}
function hudHp() { $('hp').innerHTML = Array.from({ length: G.L.hp }, (_, i) => `<i class="${i < G.hp ? '' : 'off'}"></i>`).join(''); $('hp').setAttribute('aria-label', `체력 ${G.hp}`); }
const memo = {};
function text(id, v) { if (memo[id] !== v) { memo[id] = v; $(id).textContent = v; } }

// ───────── 입력 ─────────
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
let wantDash = false, padDash = false;
const inForm = (e) => mode === 'menu' && e.target.closest?.('form');
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; }
  if (e.code === 'KeyM' && !e.repeat) { mute(); return; }
  if (inForm(e) || mode === 'end' || mode === 'pause') return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (mode === 'play') { keys.add(e.code); if (!e.repeat && /^(Space|Shift)/.test(e.code)) wantDash = true; }
  else if (mode === 'menu' && !e.repeat && /^(Space|Enter)$/.test(e.code) && e.target === document.body) start();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
$('view').addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || stick.id !== null) return;
  Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); $('view').setPointerCapture(e.pointerId);
  $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = '';
});
$('view').addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return;
  let dx = (e.clientX - stick.x) / 50, dy = (e.clientY - stick.y) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  stick.dx = dx; stick.dy = dy; $('stick').firstChild.style.transform = `translate(${dx * 42}px,${dy * 42}px)`;
});
const release = (e) => { if (e.pointerId === stick.id) { Object.assign(stick, { id: null, dx: 0, dy: 0 }); $('stick').hidden = true; } };
$('view').addEventListener('pointerup', release); $('view').addEventListener('pointercancel', release);
$('dash').addEventListener('pointerdown', (e) => { e.preventDefault(); wantDash = true; });
function readMove() {
  const h = (...c) => c.some((k) => keys.has(k));
  let x = h('ArrowRight', 'KeyD') - h('ArrowLeft', 'KeyA') + stick.dx, z = h('ArrowDown', 'KeyS') - h('ArrowUp', 'KeyW') + stick.dy;
  const pad = navigator.getGamepads?.()[0];
  if (pad) { if (Math.hypot(pad.axes[0], pad.axes[1]) > 0.25) { x += pad.axes[0]; z += pad.axes[1]; } const b = pad.buttons[0]?.pressed; if (b && !padDash) wantDash = true; padDash = b; }
  const l = Math.hypot(x, z); return l > 1 ? [x / l, z / l] : [x, z];
}

// ───────── 먹기·성장·피해 ─────────
function gain(xp, name, x, z, big) {
  G.combo++; G.comboT = 1.5; G.best = Math.max(G.best, G.combo); G.count++; G.eaten += xp; G.xp += xp;
  G.score += Math.round(xp * 10 * (1 + Math.min(G.combo, 50) / 10));
  if (big) pop(name + ' 처리!', x, 2 + G.R * 2, z);
  if (G.combo % 15 === 0) pop(pick(COMBO_LINES), P.x, G.R * 3.4, P.z, 'big');
  while (G.lv < GROW.length + 1 && G.xp >= GROW[G.lv - 1]) {
    G.lv++; sfx.level(); shred(P.x, G.R * 2, P.z, 40, 1.4);
    const next = ITEMS.filter((t) => t.size === G.lv).map((t) => t.name);
    toast(next.length ? `크기 ${G.lv}! 이제 ${next.slice(0, 3).join(', ')}도 삼킬 수 있어요` : `크기 ${G.lv}! 파쇄기를 막을 수 없어요`);
  }
}
function eat(it) {
  it.state = 2; place(it); const t = it.t; G.chomp = 1; sfx.eat(t.size, G.combo);
  shred(P.x - Math.sin(P.face) * G.R, G.R * 1.2, P.z - Math.cos(P.face) * G.R, 2 + t.size * 3, 0.7 + G.R * 0.35, P.face + Math.PI);
  gain(t.xp, t.name, it.x, it.z, t.size >= 3);
  if (t.burst) { burst(it.x, it.z, 34); toast('회의가 취소되었습니다! 서류가 쏟아져요'); G.shake = 0.5; }
}
function hurt(why) {
  if (G.safe > 0 || G.dash > 0 || G.done || mode !== 'play') return;
  G.hp--; G.safe = 1.5; G.combo = 0; G.shake = 0.6; hudHp(); sfx.hit(); pop(why, P.x, G.R * 3, P.z, 'bad');
  $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 90);
  if (G.hp <= 0) finish(false, '체력이 바닥났습니다. 오늘은 반차를 쓰고 푹 쉬세요.', '번아웃');
}
const POWERS = { magnet: ['강력 흡입', 9], fast: ['커피 세 잔', 8], big: ['폭풍 식욕', 8], mail: ['전체 회신', 0] };
function openGift() {
  const k = pick(Object.keys(POWERS)); sfx.power();
  if (k === 'mail') {
    toast('전체 회신 발송! 주변 업무가 모두 정리됐어요'); G.shake = 0.5; shred(P.x, 2, P.z, 90, 2);
    for (const a of actors) if (!a.dead && dist(a, P) < 32) { if (a.enemy) { gain(6, '', a.x, a.z); drop(a); } else if (a.shot) drop(a); else if (a.boss) a.stun = Math.max(a.stun, 2); }
    return;
  }
  [, G.powT] = POWERS[k]; G.pow = k; toast({ magnet: '강력 흡입! 멀리 있는 것도 빨려 와요', fast: '커피 세 잔! 엄청 빨라졌어요', big: '폭풍 식욕! 두 단계 큰 것도 삼켜요' }[k]);
}

// ───────── 적 ─────────
function shoot(kind, x, z, ang, v, why) { const m = take(kind); actors.push({ shot: true, kind, m, x, z, y: 1.6, vx: Math.sin(ang) * v, vz: Math.cos(ang) * v, life: 4, r: 0.8, s: 1 + G.lv * 0.1, why, face: ang }); }
function bomb(x, z) {
  const m = take('bomb'), mark = take('mark'), r = 4.2; mark.position.set(x, 0.09, z); mark.scale.set(0.1, 1, 0.1);
  actors.push({ shot: true, kind: 'bomb', m, mark, x, z, y: 26, fall: 1.25, r, s: 1.5, why: '회의에 붙잡혔다!', face: 0.3 });
}
function spawnEnemy() {
  const phone = Math.random() < 0.35 && G.lv > 1, a = rand(0, 7), d = 24 + G.R * 8;
  const x = clamp(P.x + Math.sin(a) * d, -HALF + 3, HALF - 3), z = clamp(P.z + Math.cos(a) * d, -HALF + 3, HALF - 3);
  if (Math.hypot(x - P.x, z - P.z) < 14) return;
  const kind = phone ? 'phone' : 'mail'; actors.push({ enemy: true, kind, m: take(kind), x, z, y: 0, r: 0.9, s: 1 + G.lv * 0.12, cd: 1.5, face: 0, hop: rand(0, 5) });
}
function spawnBoss(id) {
  const B = BOSSES[id], chief = id === 'chief', m = new THREE.Group(), who = person(B.look);
  if (chief) { m.add(cart()); who.position.set(0, 1.0, -0.6); }
  m.add(who); const tag = label(B.name, '#c8281f'); tag.position.y = chief ? 5.3 : 4.1; tag.scale.multiplyScalar(0.8); m.add(tag); scene.add(m);
  const a = P.x > 0 ? -1 : 1, b = P.z > 0 ? -1 : 1, hp = chief ? G.L.chiefHp : G.L.viceHp;
  const o = { boss: id, B, m, who, x: clamp(P.x + a * 32, -HALF + 6, HALF - 6), z: clamp(P.z + b * 24, -HALF + 6, HALF - 6), y: 0, r: chief ? 2.9 : 1.6, s: chief ? 1.75 : 1.8, hp, max: hp, stun: 1.2, cd: 2.5, cd2: 4, turbo: 5, face: 0, hop: 0, say: 0, dir: rand(0, 7) };
  actors.push(o); G[id] = o; sfx.boss(); setTense(true); talk(o, B.intro, 3);
  toast(chief ? '16시, 처장 등장! 도망치는 의전차를 돌진으로 들이받으세요' : '13시, 부처장 등장! 돌진으로 부딪쳐 결재를 받으세요', 3.6);
}
let speaker = null;
function talk(o, s, sec) { speaker = o; o.say = sec; $('bubble').textContent = s; }
function hitBoss(o) {
  if (o.stun > 0 || o.flee > 0 || o.dead) return;
  if (o.boss === 'chief' && !G.stamps[0]) { o.stun = 1; talk(o, '부처장 결재부터 받아 오세요!', 2); sfx.bump(); return; }
  o.hp--; o.stun = 0.7; o.flee = 2.4; G.shake = 0.5; sfx.bossHit(); shred(o.x, 3, o.z, 40, 1.6); G.combo++; G.comboT = 2; G.score += 500; G.dash = Math.min(G.dash, 0.05); G.safe = Math.max(G.safe, 0.8);
  const a = Math.atan2(o.x - P.x, o.z - P.z); o.kx = Math.sin(a) * 26; o.kz = Math.cos(a) * 26;
  if (o.hp > 0) { pop('설득 성공!', o.x, 6, o.z, 'big'); return; }
  const i = o.boss === 'vice' ? 0 : 1; G.stamps[i] = true; G.score += 3000 * (i + 1); G[o.boss] = null; o.gone = 2.2; talk(o, o.B.beaten, 2.2); sfx.stamp();
  $(i ? 'cell2' : 'cell1').innerHTML = seal(o.B.name); shred(o.x, 3, o.z, 90, 2);
  if (i) { G.done = 2.2; stopMusic(); sfx.win(); } else { toast('부처장 결재 완료! 16시에 처장이 나타납니다', 3); setTense(!!G.chief); }
}
function moveBoss(o, dt) {
  o.hop += dt; if (o.say > 0) o.say -= dt;
  if (o.gone) { o.gone -= dt; o.m.scale.setScalar(o.s * clamp(o.gone * 2, 0, 1)); o.who.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 2.6)); if (o.gone <= 0) drop(o); return; }
  const chief = o.boss === 'chief', d = dist(o, P), to = Math.atan2(P.x - o.x, P.z - o.z), edge = HALF - 4;
  if (o.kx) { o.x += o.kx * dt; o.z += o.kz * dt; const k = Math.exp(-6 * dt); o.kx *= k; o.kz *= k; }
  if (o.stun <= 0 && o.flee > 0) o.flee -= dt;
  if (o.stun > 0) { o.stun -= dt; o.face += dt * (o.kx && Math.abs(o.kx) + Math.abs(o.kz) > 2 ? 9 : 0); }
  else if (chief) {
    // 가장 멀리 도망칠 수 있는 방향 고르기
    let best = -1e9, dir = o.dir;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, x = o.x + Math.sin(a) * 13, z = o.z + Math.cos(a) * 13, out = Math.max(0, Math.abs(x) - edge) + Math.max(0, Math.abs(z) - edge);
      const sc = Math.min(45, Math.hypot(x - P.x, z - P.z)) - out * 5 + Math.cos(a - o.dir) * 5 - (Math.abs(x) + Math.abs(z)) * 0.06; if (sc > best) { best = sc; dir = a; }
    }
    o.dir = turn(o.dir, dir, Math.min(1, dt * 4)); o.turbo -= dt; if (o.turbo < -0.9) o.turbo = 5.5;
    const v = (d > 38 ? 7 : 13.2) * (o.flee > 0 ? 2.3 : o.turbo < 0 ? 1.6 : 1) * G.L.enemySpeed; o.x += Math.sin(o.dir) * v * dt; o.z += Math.cos(o.dir) * v * dt; o.face = o.dir;
    if ((o.cd2 -= dt) < 0) { o.cd2 = 3.2; const l = rand(2, 9); bomb(clamp(P.x + G.dx * l + rand(-3, 3), -edge, edge), clamp(P.z + G.dz * l + rand(-3, 3), -edge, edge)); }
  } else {
    const run = o.flee > 0; o.face = turn(o.face, run ? to + Math.PI : to, Math.min(1, dt * 6)); const a = to + (run ? 2.7 : d < 10 + G.R ? 1.7 : 0.25) * (Math.sin(o.hop * 0.4) > 0 ? 1 : -1), v = (run ? 19 : 8.5) * G.L.enemySpeed; o.x += Math.sin(a) * v * dt; o.z += Math.cos(a) * v * dt;
  }
  if (o.stun <= 0 && !(o.flee > 0) && (o.cd -= dt) < 0 && d < 45) {
    o.cd = chief ? 2.6 : 2.3; const n = chief ? 1 : 3;
    for (let i = 0; i < n; i++) shoot(chief ? 'folder' : 'paper', o.x, o.z, to + (i - (n - 1) / 2) * 0.32, 13.5 * G.L.enemySpeed, chief ? '야근 지시!' : '수정 요청!');
    if (Math.random() < 0.6) talk(o, pick(o.B.lines), 1.8);
  }
  o.x = clamp(o.x, -edge, edge); o.z = clamp(o.z, -edge, edge);
  const run = o.stun > 0 ? 0 : 1;
  o.y = chief ? 0 : Math.abs(Math.sin(o.hop * 8)) * 0.5 * run; o.who.rotation.z = o.stun > 0 ? Math.sin(o.hop * 14) * 0.15 : 0;
  o.who.arms.forEach((a, i) => { a.rotation.x = o.cd < 0.5 ? -2.6 : Math.sin(o.hop * 10 + i * 3) * 0.7 * run; });
  o.m.position.set(o.x, o.y, o.z); o.m.rotation.y = o.face; o.m.scale.setScalar(o.s);
  if (d < G.R + o.r * o.s * 0.8) { if (G.dash > 0) hitBoss(o); else if (o.stun <= 0 && !(o.flee > 0)) { hurt(chief ? '회의 소집!' : '재작성!'); } }
}
function moveActor(a, dt) {
  if (a.boss) return moveBoss(a, dt);
  const d = dist(a, P);
  if (a.kind === 'bomb') {
    a.fall -= dt; const k = clamp(1 - a.fall / 1.25, 0, 1); a.y = 26 * (1 - k * k) + 0.8; a.mark.scale.set(a.r * k + 0.1, 1, a.r * k + 0.1);
    if (a.fall <= 0) { shred(a.x, 1, a.z, 26, 1.5); sfx.bump(); if (d < a.r + G.R * 0.4) hurt(a.why); return drop(a); }
  } else if (a.shot) {
    a.x += a.vx * dt; a.z += a.vz * dt; a.face += dt * 6; a.life -= dt;
    if (d < G.R * 0.85 + a.r) { if (G.dash > 0) { gain(2, '', a.x, a.z); sfx.eat(1, G.combo); drop(a); return; } if (G.safe <= 0) { hurt(a.why); drop(a); return; } }
    if (a.life <= 0 || Math.abs(a.x) > HALF || Math.abs(a.z) > HALF) return drop(a);
  } else if (a.gift) {
    a.face += dt * 1.6; a.y = 0.4 + Math.sin(now * 3 + a.x) * 0.25; if (d < G.R + 1.3) { drop(a); shred(a.x, 1.5, a.z, 30, 1.2); return openGift(); }
  } else if (a.enemy) {
    const to = Math.atan2(P.x - a.x, P.z - a.z), late = 1 + G.t / G.L.time * 0.5; a.face = turn(a.face, to, Math.min(1, dt * 7)); a.hop += dt;
    if (a.kind === 'mail') { const v = 6.8 * late * G.L.enemySpeed; a.x += Math.sin(a.face) * v * dt; a.z += Math.cos(a.face) * v * dt; a.y = Math.abs(Math.sin(a.hop * 9)) * 0.45; }
    else { a.cd -= dt; a.y = a.cd < 0.6 ? Math.abs(Math.sin(a.hop * 40)) * 0.25 : 0; if (a.cd < 0 && d < 34) { a.cd = 2.8; shoot('ring', a.x, a.z, to, 11.5 * G.L.enemySpeed, '민원 전화!'); } }
    if (d > 70) return drop(a);
    if (d < G.R * 0.9 + a.r * a.s) { if (G.dash > 0 || G.lv >= 5 || G.pow === 'big') { G.chomp = 1; sfx.eat(2, G.combo); shred(a.x, 1, a.z, 16); gain(a.kind === 'mail' ? 6 : 10, a.kind === 'mail' ? '긴급 메일' : '민원 전화', a.x, a.z, true); return drop(a); } hurt(a.kind === 'mail' ? '긴급 메일!' : '민원 전화!'); }
  }
  a.m.position.set(a.x, a.y, a.z); a.m.rotation.y = a.face; a.m.scale.setScalar(a.s || 1);
}

// ───────── 동료 선생님 ─────────
function moveMate(dt) {
  const o = mate; if ((o.think = (o.think || 0) - dt) < 0 || o.target?.state) {
    o.think = 0.6; o.target = null; let b = 13 + G.R; for (const it of items) if (it.state === 0 && it.t.size <= 2 && dist(it, P) < 12 + G.R * 2) { const d = dist(it, o); if (d < b) { b = d; o.target = it; } }
  }
  const far = dist(o, P) > 16 + G.R * 3, g = far || !o.target ? { x: P.x - 3 - G.R, z: P.z + 2 } : o.target, d = dist(o, g);
  o.run = d > 0.7 ? 1 : 0;
  if (o.run) { o.face = turn(o.face, Math.atan2(g.x - o.x, g.z - o.z), Math.min(1, dt * 9)); const v = Math.min(d / dt, speed() * (far ? 1.7 : 0.95)); o.x += (g.x - o.x) / d * v * dt; o.z += (g.z - o.z) / d * v * dt; }
  if (o.target && dist(o, o.target) < 1) { const it = o.target; it.state = 2; place(it); o.target = null; G.xp += it.t.xp * 0.5; G.eaten += it.t.xp; G.count++; G.score += it.t.xp * 5; shred(o.x, 2, o.z, 4); }
  if ((o.heal -= dt) < 0 && G.hp < G.L.hp) { o.heal = 24; G.hp++; hudHp(); sfx.power(); toast(`${HEROES[o.id].title}이 커피를 건넸어요! 체력 +1`); }
  poseMate();
}
function poseMate() {
  const o = mate, s = 1 + (G.lv - 1) * 0.12, w = Math.sin(now * 14) * o.run; o.m.scale.setScalar(s); o.m.position.set(o.x, Math.abs(w) * 0.25, o.z); o.m.rotation.y = o.face; o.m.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * w * 0.9));
}

// ───────── 한 프레임 ─────────
function syncPlayer(dt) {
  G.R += (radius(G.lv) - G.R) * Math.min(1, dt * 6 || 1); G.chomp = Math.max(0, G.chomp - dt * 5);
  const mv = G.moving ? 1 : 0; P.g.position.set(P.x, Math.abs(Math.sin(now * 12)) * 0.12 * mv * G.R, P.z); P.g.rotation.y = P.face; P.g.scale.setScalar(G.R * (1 + G.chomp * 0.07));
  const open = G.dash > 0 ? 0.75 : 0.2 + Math.abs(Math.sin(now * 9)) * 0.22 * mv + G.chomp * 0.4; P.body.lid.rotation.x = lerp(P.body.lid.rotation.x, -open, 0.5);
  P.g.rotation.x = G.dash > 0 ? 0.16 : 0; P.g.visible = !(G.safe > 0 && G.dash <= 0 && mode === 'play' && !G.done && Math.sin(now * 40) > 0.3);
  P.rider.arms.forEach((a, i) => { a.rotation.x = G.dash > 0 ? -2.7 : -0.9 + Math.sin(now * 12 + i * 3) * 0.2 * mv; a.rotation.z = (i ? 1 : -1) * 0.35; });
}
function update(dt) {
  now += dt;
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if (G.done) { if ((G.done -= dt) <= 0) { G.done = 0; return finish(true); } }
  else G.t += dt;
  if (!G.tip && G.t > 5) { G.tip = true; toast('돌진하면 한 단계 큰 것도 삼키고, 부딪혀도 안 다쳐요', 3.2); }
  const hour = clockHour();
  if (!G.viceIn && hour >= BOSSES.vice.hour) { G.viceIn = true; spawnBoss('vice'); }
  if (!G.chiefIn && hour >= BOSSES.chief.hour) { G.chiefIn = true; spawnBoss('chief'); }
  if (hour >= 18 && !G.done) return finish(false, `18시가 지났는데 ${G.stamps[0] ? '처장' : '부처장'} 결재를 못 받았습니다. 김밥은 사무실로 배달됩니다.`, '야근 확정');

  // 이동
  const [mx, mz] = readMove(); G.moving = Math.hypot(mx, mz) > 0.15; if (G.moving) { const l = Math.hypot(mx, mz); G.dx = mx / l; G.dz = mz / l; P.face = turn(P.face, Math.atan2(mx, mz), Math.min(1, dt * 13)); }
  G.safe -= dt; G.dash -= dt; G.dashCd -= dt; G.bump -= dt;
  if (wantDash && G.dashCd <= 0) { G.dash = 0.28; G.dashCd = HEROES[hero].dashCooldown + 0.28; sfx.dash(); } wantDash = false;
  const v = speed(); let vx = mx * v, vz = mz * v; if (G.dash > 0) { vx = G.dx * v * 3; vz = G.dz * v * 3; if (Math.random() < 0.6) shred(P.x, G.R, P.z, 1, G.R * 0.7, P.face + Math.PI); }
  P.x += vx * dt; P.z += vz * dt;

  // 물건 빨아들이기
  const size = eatSize(), reach = G.R + 0.35 + (G.pow === 'magnet' ? 9 : 0.9 * HEROES[hero].magnet * (0.7 + G.R * 0.5)), mouth = G.R * 1.4;
  for (const it of items) {
    if (it.state === 2) continue;
    if (it.state === 3) { it.vy -= 30 * dt; it.x = clamp(it.x + it.vx * dt, -HALF + 1, HALF - 1); it.z = clamp(it.z + it.vz * dt, -HALF + 1, HALF - 1); it.y += it.vy * dt; it.rot += dt * 7; if (it.y <= 0) { it.y = 0; it.state = 0; } place(it); continue; }
    if (it.state === 1) {
      it.k += dt * 6.5; if (it.k >= 1) { eat(it); continue; } const k = Math.min(1, it.k * it.k + dt * 6);
      it.x = lerp(it.x, P.x, k); it.z = lerp(it.z, P.z, k); it.y = lerp(it.y, mouth, k); it.s = 1 - it.k * 0.75; it.rot += dt * 10; place(it); continue;
    }
    const dx = it.x - P.x, dz = it.z - P.z, d = Math.hypot(dx, dz);
    if (d > reach + it.r) continue;
    if (it.t.size <= size) { if (d < reach + it.r * 0.4) { it.state = 1; it.k = 0; } }
    else {
      const gap = G.R * 0.8 + it.r * 0.85;
      if (d < gap) { const n = d || 1; P.x = it.x - dx / n * gap; P.z = it.z - dz / n * gap; if (G.bump <= 0) { G.bump = 0.9; sfx.bump(); pop(`${it.t.name}: 크기 ${it.t.size}부터`, it.x, 2.5 + it.r, it.z); } }
    }
  }
  const lim = HALF - G.R; P.x = clamp(P.x, -lim, lim); P.z = clamp(P.z, -lim, lim);
  if ((G.refill -= dt) < 0) { // 작은 업무는 끝없이 생긴다
    G.refill = 0.06; const it = pick(items); if (it.state === 2 && it.i < it.t.n) { const p = freeSpot(it.r, 6, (p) => dist(p, P) > 20 + G.R * 5.5); if (p) { Object.assign(it, p, { state: 0, s: 1, y: 0 }); place(it); } }
  }

  if ((G.spawn -= dt) < 0) { G.spawn = G.L.spawn * rand(0.8, 1.2); if (actors.filter((a) => a.enemy).length < 9) spawnEnemy(); }
  if ((G.gift -= dt) < 0) { G.gift = 16; const p = freeSpot(1.2, 30, (p) => { const d = dist(p, P); return d > 9 && d < 24; }); if (p) actors.push({ gift: true, kind: 'gift', m: take('gift'), ...p, y: 0, s: 1 + G.lv * 0.1, face: 0 }); }
  if (G.pow && (G.powT -= dt) <= 0) G.pow = null;
  if (!G.done) for (const a of actors) { if (!a.dead) moveActor(a, dt); if (mode !== 'play') return; } else for (const a of actors) if (a.gone) moveBoss(a, dt);
  actors = actors.filter((a) => !a.dead);
  if (G.combo && (G.comboT -= dt) <= 0) G.combo = 0;
  moveMate(dt); syncPlayer(dt); moveBits(dt); hud(hour);
}
function hud(hour) {
  text('level', G.lv); const a = GROW[G.lv - 2] || 0, b = GROW[G.lv - 1]; $('grow').style.width = (b ? clamp((G.xp - a) / (b - a), 0, 1) * 100 : 100) + '%';
  text('score', G.score.toLocaleString('ko-KR')); const m = Math.floor((hour % 1) * 60); text('clock', `${String(Math.floor(hour)).padStart(2, '0')}:${String(m).padStart(2, '0')}`); $('clock').parentElement.classList.toggle('late', hour > 17);
  text('todo', `업무 처리 ${Math.min(100, Math.floor(G.eaten / TOTAL * 100))}%`); text('combo', G.combo > 2 ? `콤보 ${G.combo}` : ''); text('power', G.pow ? `${POWERS[G.pow][0]} ${Math.ceil(G.powT)}초` : '');
  $('dashfill').style.height = clamp(1 - G.dashCd / (HEROES[hero].dashCooldown + 0.28), 0, 1) * 100 + '%';
  const o = G.stamps[0] ? G.chief : G.vice; $('bossbar').hidden = !o;
  if (o) { text('bossname', `${o.B.name} 설득`); const h = Array.from({ length: o.max }, (_, i) => `<i class="${i < o.hp ? '' : 'off'}"></i>`).join(''); if (memo.bh !== h) { memo.bh = h; $('bosshp').innerHTML = h; } }
  let off = false;
  if (o) { const p = screen(o.x, 2, o.z), cx = innerWidth / 2, cy = innerHeight / 2; off = p.x < 30 || p.x > innerWidth - 30 || p.y < 30 || p.y > innerHeight - 30;
    if (off) { const a = Math.atan2(p.y - cy, p.x - cx), k = Math.min((cx - 70) / Math.abs(Math.cos(a) || 1e-6), (cy - 120) / Math.abs(Math.sin(a) || 1e-6)), e = $('arrow'); e.style.left = cx + Math.cos(a) * k + 'px'; e.style.top = cy + Math.sin(a) * k + 'px'; e.firstElementChild.style.transform = `rotate(${a + Math.PI / 2}rad)`; e.lastElementChild.textContent = o.B.name; } }
  $('arrow').hidden = !off;
}
const SKY = [[9, 0x9ccbe0, 0xfff1d6, 2.1], [12, 0xa6d4ea, 0xffffff, 2.5], [16, 0xf0c08a, 0xffd9a0, 2.4], [18, 0x6d5a94, 0xff9a62, 2.0]].map(([h, a, b, i]) => [h, new THREE.Color(a), new THREE.Color(b), i]);
scene.background = new THREE.Color(); let shown = 0;
const look = new THREE.Vector3(), eye = new THREE.Vector3(); let snap = true;
function draw(dt) {
  const h = clockHour(); let i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; const A = SKY[i], B = SKY[i + 1], k = clamp((h - A[0]) / (B[0] - A[0]), 0, 1);
  scene.background.lerpColors(A[1], B[1], k); sun.color.lerpColors(A[2], B[2], k); sun.intensity = lerp(A[3], B[3], k); hemi.color.lerpColors(A[2], B[2], k * 0.5);
  const wide = innerWidth > 760, tall = innerWidth < innerHeight; let tx = P.x, ty = 1, tz = P.z, d = (15 + G.R * 9) * (tall ? 1.3 : 1);
  if (mode === 'menu') { d = wide ? 14 : 21; tx = wide ? P.x - 2.1 * Math.min(1.35, camera.aspect / 1.6) : P.x + 1.6; ty = wide ? 1.7 : -2.7; }
  const px = tx, py = ty + d * (mode === 'menu' ? 0.32 : 0.82), pz = tz + d * (mode === 'menu' ? 0.95 : 0.6), e = snap ? 1 : 1 - Math.exp(-dt * 6); snap = false;
  look.lerp(V.set(tx, ty, tz), e); eye.lerp(V.set(px, py, pz), e); camera.position.copy(eye);
  if (G.shake > 0) { G.shake -= dt; if (!calm) { camera.position.x += rand(-1, 1) * G.shake * 0.8; camera.position.y += rand(-1, 1) * G.shake * 0.8; } }
  camera.lookAt(look);
  const s = 24 + G.R * 11; sun.position.set(P.x - 26, 52, P.z + 20 - k * 6); sun.target.position.set(P.x, 0, P.z);
  if (Math.abs(shown - s) > 1) { shown = s; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 180 }); sun.shadow.camera.updateProjectionMatrix(); }
  const say = speaker && speaker.say > 0 && !speaker.dead && mode === 'play'; if (say) { camera.updateMatrixWorld(); const p = screen(speaker.x, speaker.boss === 'chief' ? 11 : 9, speaker.z); $('bubble').style.left = clamp(p.x, 130, innerWidth - 130) + 'px'; $('bubble').style.top = clamp(p.y, 130, innerHeight - 60) + 'px'; } $('bubble').hidden = !say;
  renderer.render(scene, camera);
}

// ───────── 흐름 ─────────
function setMode(m) { mode = m; $('menu').hidden = m !== 'menu'; $('hud').hidden = m === 'menu' || m === 'end'; $('paused').hidden = m !== 'pause'; $('end').hidden = m !== 'end'; $('pause').hidden = m !== 'play'; document.body.classList.toggle('menu', m === 'menu'); if (m !== 'play') { keys.clear(); Object.assign(stick, { id: null, dx: 0, dy: 0 }); $('stick').hidden = true; } }
function start() { document.activeElement?.blur(); initAudio(); reset(); setMode('play'); startMusic(); sfx.stamp(); toast('나보다 작은 업무는 모두 삼키세요!', 3.2); }
function pause() { setMode('pause'); stopMusic(); $('resume').focus(); }
function resume() { document.activeElement?.blur(); setMode('play'); startMusic(); }
function home() { stopMusic(); $('toast').classList.remove('on'); snap = true; reset(); setMode('menu'); }
function finish(ok, why, title) {
  stopMusic(); if (!ok) sfx.lose(); $('toast').classList.remove('on'); toastT = 0;
  if (ok) G.score += Math.round((G.L.time - G.t) * 50) + G.hp * 500;
  let best = 0; try { best = +localStorage.getItem('kaltoe-best') || 0; if (G.score > best) localStorage.setItem('kaltoe-best', G.score); } catch { /* 저장 불가 환경 */ }
  $('verdict').textContent = ok ? '칼퇴 승인' : title; $('verdict').className = 'verdict ' + (ok ? 'ok' : 'no');
  $('reason').textContent = ok ? `${HEROES[hero].title}과 ${HEROES[mate.id].title}, ${$('clock').textContent}에 나란히 퇴근합니다. 수고하셨습니다!` : why;
  $('e0').innerHTML = seal(HEROES[hero].name); ['e1', 'e2'].forEach((id, i) => ($(id).innerHTML = G.stamps[i] ? seal(i ? '처장' : '부처장') : ''));
  $('stats').innerHTML = [['처리한 업무', `${G.count.toLocaleString('ko-KR')}건`], ['최대 콤보', G.best], ['파쇄기 크기', G.lv], ['점수', G.score.toLocaleString('ko-KR') + (G.score > best ? ' (최고 기록)' : '')]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  P.g.visible = true; setMode('end'); $('again').focus();
}
function mute() { $('mute').textContent = toggleMute() ? '소리 켜기' : '소리 끄기'; }
$('heroes').innerHTML = Object.entries(HEROES).map(([k, h]) => `<label><input type="radio" name="hero" value="${k}"${k === hero ? ' checked' : ''}><b>${h.title}</b><small>${h.skill}: ${h.skillDesc}</small></label>`).join('');
$('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<label><input type="radio" name="level" value="${k}"${k === level ? ' checked' : ''}>${l.label}</label>`).join('');
$('form').addEventListener('change', (e) => { if (e.target.name === 'hero') { hero = e.target.value; dress(); poseMate(); } else level = e.target.value; });
$('form').addEventListener('submit', (e) => { e.preventDefault(); start(); });
$('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = $('home').onclick = home; $('again').onclick = start; $('mute').onclick = (e) => { mute(); e.currentTarget.blur(); };

function fit() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', fit);
let last = 0, slow = 0;
function frame(t) {
  const raw = (t - last) / 1000, dt = Math.min(0.05, raw); last = t;
  if (mode === 'play') { update(dt); slow = raw > 0.04 && raw < 0.2 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90 && ratio > 0.8) { ratio *= 0.8; slow = 0; fit(); } } // 느린 기기는 해상도를 낮춘다
  else if (mode !== 'pause') { now += dt; G.moving = false; syncPlayer(dt); poseMate(); moveBits(dt); }
  draw(dt); requestAnimationFrame(frame);
}
(async () => {
  try { await Promise.race([Promise.all(['가나', 'ab'].map((s) => document.fonts.load('60px Jua', s))), new Promise((r) => setTimeout(r, 3000))]); } catch { /* 기본 글꼴 사용 */ }
  for (const k in HEROES) { people[k] = person(HEROES[k].look); tags[k] = label(HEROES[k].title); tags[k].position.y = 4; people[k].add(tags[k]); }
  buildFloor(); fit(); reset(); setMode('menu'); requestAnimationFrame(frame);
})();
// 점검용: 콘솔에서 상태를 보거나 시간을 빨리 돌릴 수 있음
window.__game = { get G() { return G; }, get mode() { return mode; }, P, keys, update, draw, start, reset, home, dash() { wantDash = true; }, get items() { return items; }, get actors() { return actors; }, set hero(v) { hero = v; }, set level(v) { level = v; } };
