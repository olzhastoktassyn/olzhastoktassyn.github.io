// Колледж картасы: эвакуация жоспары, фотолар және 2ГИС бойынша.
import * as THREE from 'three';

export const B = { x0: -60, x1: 138, z0: -32, z1: 25.4 };
export const F2 = 100;            // екінші қабат x бойынша осынша жылжытылған
export const walls = [];          // {x0,z0,x1,z1,see} see=true: көру сызығын жаппайды
export const bushes = [];         // жасырынатын жерлер {x,z,r}
export const doors = [];          // жабық кабинеттер: ішінен мұғалім шығады
export const gate = { x0: 6.6, z0: 18.5, x1: 9.9, z1: 18.8 };                 // турникет
export const KPP = { x0: 6.7, x1: 9.85, z0: 16.9, z1: 18.5, x: 8.2, z: 17.7, gx: 3.9, gz: 19.6 }; // бет сканері тұрған орын
// баспалдақ: 1-қабатта бір кең марш, 2-қабатта екі бүйір марш
export const stairs = [{ x: 12, z: -4.3, ox: F2 + 10, oz: -1.7 }, { x: F2 + 10, z: -4.9, ox: 12, oz: -1.5 }, { x: F2 + 14, z: -4.9, ox: 12, oz: -1.5 }];
// дәліздегі камералар: a бағыты, sw бұрылу ауқымы, c қай курстан бастап
const QT = Math.PI / 2;
export const cams = [{ x: 12, z: -1.8, a: 0, sw: .8, c: 1 }, { x: F2 - 8.6, z: 0, a: QT, sw: .35, c: 1 }, { x: 33.6, z: 0, a: -QT, sw: .35, c: 2 }, { x: -23.6, z: 0, a: QT, sw: .35, c: 2 }, { x: F2 + 33.6, z: 0, a: -QT, sw: .35, c: 2 }];
export const month = new Date().getMonth();
export const winter = month === 11 || month < 2;
const autumn = month >= 8 && month <= 10;

const C = winter
  ? { grass: 0xb9cbd6, turf: 0x9cc0ac, path: 0x9ea6ae, tree: 0xd3e0e8, tree2: 0xb9ccd8, bush: 0x3f7a55, cap: 0xe4edf2, sky: 0xc3d8e2 }
  : autumn
  ? { grass: 0x9fae5c, turf: 0x5fa552, path: 0xcbb999, tree: 0xf0b429, tree2: 0xdf8f22, bush: 0x3f7f45, cap: 0x5b9a55, sky: 0xf0dcc0 }
  : { grass: 0x86bb62, turf: 0x55a552, path: 0xd3c4a6, tree: 0x4f9a4a, tree2: 0x6fb352, bush: 0x3a7f45, cap: 0x5ea85a, sky: 0xbfe0ee };
export const SKY = C.sky;

const boxes = [], cyls = [], balls = [], cones = [];
const box = (x, y, z, w, h, d, c) => boxes.push([x, y, z, w, h, d, c]);
const cyl = (x, y, z, r, h, c) => cyls.push([x, y, z, r, h, r, c]);
const ball = (x, y, z, r, c, ry = r) => balls.push([x, y, z, r, ry, r, c]);
const cone = (x, y, z, r, h, c) => cones.push([x, y, z, r, h, r, c]);
const solid = (x0, z0, x1, z1, see = false) => walls.push({ x0, z0, x1, z1, see });

const WH = 1.7, T = 0.3, BR = 0xead9bb, INW = 0xf6efe0;
function wall(a, b, k, horiz, doors = [], col = INW, windows = false) {
  // a..b аралығындағы қабырға, k: екінші координата, doors: [орта, ені]
  const cuts = doors.map(([c, w]) => [c - w / 2, c + w / 2]).sort((p, q) => p[0] - q[0]);
  let s = a; const segs = [];
  for (const [p, q] of cuts) { segs.push([s, p]); s = q; }
  segs.push([s, b]);
  for (const [p, q] of segs) {
    if (q - p < 0.05) continue;
    const m = (p + q) / 2, L = q - p + T;
    if (horiz) { box(m, WH / 2, k, L, WH, T, col); box(m, WH + .04, k, L, .08, T + .06, 0x9b6b48); solid(p - T / 2, k - T / 2, q + T / 2, k + T / 2); }
    else { box(k, WH / 2, m, T, WH, L, col); box(k, WH + .04, m, T + .06, .08, L, 0x9b6b48); solid(k - T / 2, p - T / 2, k + T / 2, q + T / 2); }
    if (windows) for (let i = p + 1.6; i < q - 1.2; i += 2.6) horiz ? box(i, 1, k, 1.4, .9, T + .06, 0x7fb4cc) : box(k, 1, i, T + .06, .9, 1.4, 0x7fb4cc);
  }
}

// ЖОСПАР: эвакуация жоспарындағы бөлмелер, нөмірлері есіктегідей.
// n нөмірі, a..b аралығы, s жағы (n жоғары, s төмен), t түрі, who: жабық болса ішінен кім шығады, d есік орны
const L0 = -24, R0 = 34, Y = 0xf0b323, BL = 0x2430a8, GR = 0x0f5a41;
export const PLAN = [
  [
    { n: '119', a: -24, b: -20, s: 'n', t: 'office' }, { n: '117', a: -20, b: -14, s: 'n', t: 'class' }, { n: '115', a: -14, b: -8, s: 'n', t: 'class' }, { n: 'WC', a: -8, b: -4.4, s: 'n', t: 'wc' }, { n: '113', a: -4.4, b: .4, s: 'n', who: 'zavuch' }, { n: '111', a: .4, b: 5.4, s: 'n', t: 'office' }, { n: '109', a: 5.4, b: 9, s: 'n', who: 'tarbie' },
    { a: 9, b: 15, s: 'n', t: 'open' }, { n: '105', a: 15, b: 18.6, s: 'n', t: 'office' }, { n: '103', a: 18.6, b: 25.6, s: 'n', t: 'class', d: 23.8, leaf: 1 }, { n: '101', a: 25.6, b: 34, s: 'n', who: 'director', d: 31.6 },
    { n: '118', a: -24, b: -20, s: 's', t: 'office' }, { n: '116', a: -20, b: -14, s: 's', t: 'class' }, { n: '114', a: -14, b: -8, s: 's', t: 'pc' }, { n: '112', a: -8, b: -3, s: 's', t: 'class', d: -4.4, leaf: 1 }, { n: '110', a: -3, b: 5.4, s: 's', t: 'class', d: -1.6 }, { n: '107', a: 5.4, b: 9, s: 's', t: 'side' },
    { a: 9, b: 15, s: 's', t: 'open' }, { n: '108', a: 15, b: 18.6, s: 's', t: 'side' }, { n: '106', a: 18.6, b: 22.2, s: 's', t: 'office' }, { n: '104', a: 22.2, b: 28.2, s: 's', t: 'class', leaf: 1 }, { n: '102', a: 28.2, b: 34, s: 's', t: 'class' },
  ], [
    { n: '213', a: -9, b: -5.2, s: 'n', t: 'office' }, { n: '211', a: -5.2, b: -.4, s: 'n', t: 'class' }, { n: '209', a: -.4, b: 5, s: 'n', t: 'class', leaf: 1 }, { n: '207', a: 5, b: 9, s: 'n', t: 'office' },
    { a: 9, b: 15, s: 'n', t: 'open' }, { n: '205', a: 15, b: 18.6, s: 'n', t: 'office' }, { n: '203', a: 18.6, b: 25.6, s: 'n', t: 'pc' }, { n: '201', a: 25.6, b: 34, s: 'n', t: 'class', d: 27.4 },
    { n: '210', a: -9, b: -3.6, s: 's', t: 'class' }, { n: '208/2', a: -3.6, b: .2, s: 's', who: 'tarbie' }, { n: '208', a: .2, b: 6.2, s: 's', t: 'class', d: 1.6 }, { n: '206', a: 6.2, b: 17.8, s: 's', t: 'lib' },
    { n: '204', a: 17.8, b: 24.4, s: 's', t: 'class', d: 19.6 }, { n: '202/2', a: 24.4, b: 28.2, s: 's', who: 'tarbie' }, { n: '202', a: 28.2, b: 34, s: 's', t: 'class' },
  ],
];
// студент пайда болатын жерлер
export const starts = [
  { n: '115-кабинет', x: -13.2, z: -3.2 }, { n: '114-кабинет', x: -13.2, z: 3.2 }, { n: '110-кабинет', x: 4.4, z: 3.2 }, { n: '102-кабинет', x: 33.1, z: 3.2 },
  { n: '203-кабинет, 2-қабат', x: F2 + 19.5, z: -3.2 }, { n: '208-кабинет, 2-қабат', x: F2 + 5.4, z: 3.2 }, { n: '206, кітапхана', x: F2 + 7.2, z: 7.8 }, { n: 'Акт залы, 2-қабат', x: F2 - 17.6, z: -7.6 },
  { n: 'Спортзал', x: -33.4, z: -27.4 }, { n: 'Б корпусы', x: 1, z: -27.6 },
];
export const GOAL = { x: -6, z: 24 };

function desk(x, z, pc) {
  box(x, .62, z, 1.3, .08, .6, 0xd9a566); box(x - .55, .3, z, .08, .6, .5, 0x8d8f95); box(x + .55, .3, z, .08, .6, .5, 0x8d8f95);
  if (pc) { box(x, .9, z - .1, .6, .4, .05, 0x20303a); }
  solid(x - .65, z - .3, x + .65, z + .3, true);
}
export const seats = []; // партада отырған студенттер
function classroom(cx, w, north, pc) {
  const z0 = north ? -8.7 : 8.7, dir = north ? 1 : -1, n = Math.max(1, Math.floor((w - 1) / 2.15));
  box(cx, 1.05, z0, Math.min(3.4, w - 1.2), .95, .08, 0x1f5a48);
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) {
    const x = cx + (k - (n - 1) / 2) * 2.15, z = z0 + dir * (2 + r * 1.75);
    desk(x, z, pc); if ((r * n + k + Math.round(Math.abs(cx))) % 3) seats.push([x, z + dir * .62, north ? Math.PI : 0]);
  }
}
function tree(x, z, s = 1, k = 0) {
  s *= .78;
  cyl(x, .9 * s, z, .2 * s, 1.8 * s, 0x6d5140);
  ball(x, 2.7 * s, z, 1.35 * s, k ? C.tree2 : C.tree, 1.2 * s); ball(x + .7 * s, 2.2 * s, z + .4 * s, .85 * s, k ? C.tree : C.tree2);
  solid(x - .2, z - .2, x + .2, z + .2);
}
function bush(x, z, r = 1.05) {
  ball(x, .62, z, r, C.bush, .95); ball(x + .15, 1.18, z - .1, r * .66, C.cap, .5); bushes.push({ x, z, r: r + .1 });
}
function plant(x, z) { cyl(x, .3, z, .42, .6, 0xb4583c); ball(x, 1.05, z, .72, 0x3f7f45, .8); ball(x + .2, 1.5, z - .1, .42, 0x5b9a55); bushes.push({ x, z, r: .85 }); }
function lamp(x, z) {
  cyl(x, 1.5, z, .07, 3, 0x20282c); box(x, 2.95, z, 1.1, .07, .07, 0x20282c);
  for (const s of [-.55, .55]) { box(x + s, 2.65, z, .28, .42, .28, 0xfff1b8); cone(x + s, 2.95, z, .26, .2, 0x20282c); }
  solid(x - .12, z - .12, x + .12, z + .12, true);
}
function bench(x, z) { box(x, .45, z, 1.9, .08, .5, 0x2f9e55); box(x, .75, z - .25, 1.9, .4, .07, 0x2f9e55); box(x - .8, .2, z, .1, .4, .45, 0x333b40); box(x + .8, .2, z, .1, .4, .45, 0x333b40); solid(x - .95, z - .3, x + .95, z + .3, true); }

export function label(text, { w = 6, size = 64, color = '#6b5a40', bg = null, weight = 800, font = '"Golos Text",sans-serif' } = {}) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 128;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 768, 128); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${weight} ${size}px ${font}`; while (g.measureText(text).width > 740 && size > 20) g.font = `${weight} ${size -= 3}px ${font}`;
  g.fillText(text, 384, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 6), new THREE.MeshBasicMaterial({ map: t, transparent: !bg, depthWrite: !!bg }));
}

export function build(scene) {
  const flat = (x0, z0, x1, z1, y, c) => box((x0 + x1) / 2, y - .05, (z0 + z1) / 2, x1 - x0, .1, z1 - z0, c);
  const inst = (list, geo, g) => {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, y, z, w, h, d, col], i) => { o.position.set(x, y, z); o.scale.set(w, Math.abs(h), d); o.rotation.x = h < 0 ? Math.PI : 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHex(col)); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); list.length = 0;
  };
  const geos = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.IcosahedronGeometry(1, 2), new THREE.ConeGeometry(1, 1, 10)];
  const flush = g => [boxes, cyls, balls, cones].forEach((l, i) => inst(l, geos[i], g));
  const floorText = (g, t, x, z, w = 6, y = .07, color = '#75624a') => { const l = label(t, { w, color }); l.rotation.x = -Math.PI / 2; l.position.set(x, y, z); g.add(l); };
  // қабырға үстіндегі еңкейген тақтайша: нөмірлер мен дәліздегі жазулар
  const plate = (g, t, x, z, w, bg, color = '#ffffff', h = 1.9) => { const l = label(t, { w, bg, color, size: 100 }); l.rotation.x = -.75; l.position.set(x, h, z); g.add(l); return l; };
  const hex = c => '#' + c.toString(16).padStart(6, '0');

  // А корпусының бір қабаты
  function storey(f, g) {
    const X = f * F2, left = f ? -9 : L0, TILE = 0xcfc8b8, WOOD = 0x6b5548;
    flat(X + L0, -9, X + R0, 9, .02, f ? WOOD : TILE); if (f) flat(X + 9, -9, X + 15, 2, .03, TILE);
    wall(X + L0, X + R0, -9, true, f ? [] : [[12, 2.6]], BR, true); wall(X + L0, X + R0, 9, true, f ? [] : [[12, 2.6]], BR, true); wall(-9, 9, X + L0, false, [], BR, true); wall(-9, 9, X + R0, false, [], BR, true);
    for (const side of ['n', 's']) {
      const N = side === 'n', k = N ? -2 : 2, far = N ? -9 : 9, o = N ? 1 : -1, cuts = [], segs = []; let s0 = X + left;
      for (const q of PLAN[f]) {
        if (q.s !== side) continue; const a = X + q.a, b = X + q.b, m = (a + b) / 2, w = b - a, col = f ? GR : q.b <= 9 ? Y : BL, dx = q.d !== undefined ? X + q.d : m;
        const sideDoor = !N && !f && (q.b === 9 || q.b === 15); if (q.b < R0) wall(Math.min(k, far), Math.max(k, far), b, false, sideDoor ? [[3.7, 1.6]] : [], sideDoor && q.b === 15 ? 0x2f45b5 : INW);
        if (q.t === 'open') { segs.push([a, b]); continue; }
        if (q.n && q.t !== 'side' && q.t !== 'lib') { plate(g, q.n, dx, k + (N ? .1 : 0), q.n.length > 3 ? 2.6 : 2, hex(col), col === Y ? '#1c1c1c' : '#ffffff'); }
        if (q.who) {
          box(m, WH + .02, (k + far) / 2, w - .3, .1, 6.7, 0x7d8790); floorText(g, { director: 'Директор', zavuch: 'Завуч', tarbie: 'Тәрбие завучі' }[q.who], m, N ? -5 : 5.4, Math.max(4, w - .4), WH + .12, '#ffffff');
          const mat = new THREE.Mesh(geos[0], new THREE.MeshLambertMaterial({ color: 0x3a2a22 })), rug = new THREE.Mesh(geos[0], new THREE.MeshLambertMaterial({ color: col }));
          mat.scale.set(1.4, 1.5, .1); mat.position.set(dx, .75, k + o * .18); rug.scale.set(2, .06, 1); rug.position.set(dx, .05, k + o * .8); g.add(mat, rug); doors.push({ x: dx, z: k + o * .8, a: N ? 0 : Math.PI, f, who: q.who, parts: [mat, rug], base: [0x3a2a22, col] }); continue;
        }
        const FL = { office: 0xe3ddcf, class: 0xe9e2d2, pc: 0xd5e4ec, wc: 0xc9dde4, side: 0xe3ddcf, lib: 0xcbb596 }[q.t]; flat(a, Math.min(k, far), b, Math.max(k, far), .03, FL);
        if (q.t !== 'side' && q.t !== 'lib') { cuts.push([dx, 1.7]); flat(dx - .85, k - .5, dx + .85, k + .5, .05, col); for (const e of [-1, 1]) box(dx + e * .93, WH / 2 + .05, k, .16, WH + .1, T + .12, col); }
        if (q.leaf) { const lx = dx + .98; box(lx, .85, k + o * .72, .09, 1.7, 1.15, 0x3a2a22); solid(lx - .08, Math.min(k, k + o * 1.3), lx + .08, Math.max(k, k + o * 1.3)); } // ашық есік: артына тығылуға болады
        if (q.t === 'class' || q.t === 'pc') classroom(m, w, N, q.t === 'pc');
        if (q.t === 'office') { desk(m + .3, far + (N ? 2 : -2), true); box(a + .5, .8, far + (N ? 1.6 : -1.6), .5, 1.6, 1.8, 0x8a5a36); solid(a + .2, N ? far + .6 : far - 2.6, a + .8, N ? far + 2.6 : far - .6); }
        if (q.t === 'side') { box(m, .45, 7.6, 1.6, .9, .7, 0x8a5a36); solid(m - .8, 7.2, m + .8, 8, true); floorText(g, q.n, m, 5.6, 2.6); }
        if (q.t === 'wc') { for (let i = 0; i < 2; i++) { box(a + 1 + i * 1.5, .6, -7.2, .08, 1.2, 2.6, 0x9fb6c0); box(a + 1.7 + i * 1.3, .25, -8.1, .5, .5, .6, 0xffffff); } solid(a + .3, -8.8, b - .3, -7.6, true); box(b - .5, .5, -4.4, .5, .2, 1.8, 0xffffff); }
        if (q.t === 'lib') {
          // 206: шыны қабырға, ішінде кітап сөресі мен көк қабырғалар
          segs.push([a, b]); for (const [p, e] of [[a, X + 11], [X + 13, b]]) { box((p + e) / 2, .2, 2, e - p, .4, .16, 0xffffff); box((p + e) / 2, 1.66, 2, e - p, .1, .16, 0xffffff); for (let i = 0; i <= 3; i++) box(p + (e - p) * i / 3, .9, 2, .1, 1.6, .16, 0xffffff); solid(p, 1.88, e, 2.12, true); }
          plate(g, '206', X + 12, 2, 2.6, '#8c8f96', '#ffffff', 2.05); floorText(g, 'Кітапхана', m, 6.9, 5);
          box(b - .35, .85, 5.4, .1, 1.7, 6.4, 0x2f45b5); box(a + .35, .85, 5.4, .1, 1.7, 6.4, 0x2f45b5);
          box(b - .75, .85, 5.4, .55, 1.7, 5, 0x9a6b3f); for (let i = 0; i < 15; i++) box(b - 1.02, .45 + (i % 3) * .5, 3.2 + Math.floor(i / 3) * 1, .12, .34, .7, [0xc5362b, 0x2f6fb0, 0xffc23d, 0x3f7f45, 0xffffff][i % 5]); solid(b - 1.05, 2.8, b - .4, 8);
          for (const x of [9, 14.4]) { box(X + x, .6, 5.2, 2, .1, 1, 0xd9a566); cyl(X + x, .3, 5.2, .1, .6, 0x333b40); solid(X + x - 1, 4.7, X + x + 1, 5.7, true); } box(X + 9.6, .75, 8, 3, 1.5, .5, 0x9a6b3f); solid(X + 8.1, 7.7, X + 11.1, 8.3);
          for (const x of [8.4, 15.6]) { box(X + x, .5, 1.45, 3, .12, .5, 0xffc21a); box(X + x, .24, 1.45, 2.8, .36, .1, 0x23272b); solid(X + x - 1.5, 1.2, X + x + 1.5, 1.7, true); }
        }
      }
      for (const [a, b] of segs) { wall(s0, a, k, true, cuts.filter(c => c[0] < a && c[0] > s0)); s0 = b; }
      if (s0 < X + R0) wall(s0, X + R0, k, true, cuts.filter(c => c[0] > s0));
    }
    // өрт сөндіргіштер, дәліз соңындағы орындықтар
    for (const [x, z] of [[8.6, -1.7], [16, -1.7], [32.6, -1.7]]) cyl(X + x, .8, z, .13, .5, 0xd0201a);
    box(X + 33.4, .45, 0, .5, .12, 2.4, f ? 0x23272b : 0x2430a8); solid(X + 33.1, -1.2, X + 33.7, 1.2, true);
    if (!f) {
      // холл: сары жол, көк қабырға, диван, ту, экран
      for (const [a, b, c, d] of [[11.8, -1.2, 12.2, 13], [12, -.2, 32.6, .2]]) flat(a, b, c, d, .06, 0xffc21a);
      box(14.3, .4, 5.9, .9, .5, 2.3, 0x17191c); box(14.65, .75, 5.9, .2, .7, 2.3, 0x17191c); solid(13.85, 4.7, 14.85, 7.1, true);
      box(14.6, .85, 8, .12, 1.7, 1.5, 0x3a8fe0); cyl(14.1, 1.1, 7.8, .035, 2.2, 0xd9b04a); box(14.1, 1.55, 8.1, .06, .9, .6, 0x16a5b0); ball(14.08, 1.6, 8.1, .15, 0xffd23f); for (const z of [7.5, 8.7]) cyl(13.6, .4, z, .05, .8, 0xd9b04a); solid(13.5, 7.4, 14.85, 8.85, true);
      box(9.55, 1.05, 5.9, .1, .9, 1.7, 0x1a2a6c); box(9.6, .35, 5.9, .5, .1, 1.5, 0x23272b); solid(9.2, 5, 9.9, 6.8, true); for (const z of [4.95, 8]) { box(9.55, .5, z, .5, .3, .9, 0xffffff); cone(9.55, .95, z, .32, .7, 0x3f7f45); }
      const j = label('JAMBYL INNOVATION HIGH COLLEGE', { w: 3.6, bg: '#2430a8', color: '#ffffff', size: 60 }); j.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); j.position.set(15, WH + .14, 6.4); g.add(j);
      plate(g, 'TALPYN', 1.6, 2, 3.4, '#f0b323', '#1c1c1c'); plate(g, 'OQY', 20.6, -1.9, 2.6, '#6f8fe0'); plate(g, 'ШЫҒУ', 12, -9, 2, '#1d7a3a', '#ffffff', 2);
      // кіреберіс бөлме
      flat(7, 9, 17, 13, .02, TILE); wall(9, 13, 7, false, [], BR, true); wall(9, 13, 17, false, [], BR, true); wall(7, 17, 13, true, [[12, 2.6]], BR, true); for (const x of [8.4, 15.6]) plant(x, 11.8);
      // орталық баспалдақ, екі жағымен артқы есікке өтуге болады
      for (let i = 0; i < 8; i++) box(12, .1 + i * .11, -3.6 - i * .42, 1.9, .2 + i * .22, .42, i % 2 ? 0xc9c0ae : 0xb3a993); for (const x of [11, 13]) { box(x, .8, -5.2, .08, 1.4, 3.6, 0xa9b3b8); solid(x - .06, -7, x + .06, -3.5, true); } solid(11, -7.1, 13, -5.4, true); floorText(g, '↑ 2-қабат', 12, -2.6, 2.6, .09, '#17756f');
    } else {
      // екі бүйір марш, ортасы ашық: төменде холл көрінеді
      box(X + 12, .04, -5.4, 2, .06, 6.6, 0x3b4148); solid(X + 11, -8.8, X + 13, -2.3, true); for (const x of [11, 13]) box(X + x, .85, -5.4, .07, .07, 6.4, 0xb9c2c6); box(X + 12, .85, -2.3, 2, .07, .07, 0xb9c2c6); for (const x of [11, 12, 13]) cyl(X + x, .45, -2.3, .05, .9, 0xb9c2c6);
      for (const x of [10, 14]) { for (let i = 0; i < 7; i++) box(X + x, .05, -4.2 - i * .5, 1.6, .06, .4, i % 2 ? 0xc9c0ae : 0x9f9683); floorText(g, '↓', X + x, -3.3, 2.4, .09, '#17756f'); solid(X + x - 1, -8.8, X + x + 1, -6.2, true); }
      if (winter) for (let i = 0; i < 7; i++) ball(X + 11.2 + (i % 4) * .5, .6 + (i % 3) * .25, -2.55 - (i % 2) * .3, .24, 0xb3142c);
      plate(g, 'ARMANDA', X + 22.4, 2, 3, '#f0b323', '#1c1c1c'); plate(g, 'BIRINSHI BOL', X + 4.4, 2, 2.9, '#f0b323', '#1c1c1c');
      // акт залы: дәліз соңындағы шыны есіктің ар жағы
      flat(X + L0, -9, X - 9, 9, .03, 0x5a4a42); wall(-9, 9, X - 9, false, [[0, 2]], 0x2b3036); for (const z of [-8.85, 8.85]) box(X - 16.5, .85, z, 14.6, 1.7, .12, 0xd9d43c);
      box(X - 21.6, .35, 0, 4.6, .7, 12, 0x4a2f22); box(X - 23.6, 1.3, 0, .12, 1.9, 6, 0x6a5cff); for (const z of [-5.6, 5.6]) box(X - 19.5, 1.2, z, .3, 2.2, 1.2, 0x2c2024); solid(X - 23.9, -6, X - 19.3, 6, true);
      for (let r = 0; r < 3; r++) for (const z of [-5.4, 5.4, -2.6, 2.6]) { const x = X - 17 + r * 2.2; box(x, .42, z, .5, .1, 2, 0x17191c); box(x + .24, .75, z, .07, .6, 2, 0x17191c); solid(x - .28, z - 1, x + .3, z + 1, true); }
      floorText(g, 'Акт залы', X - 14.4, -7.6, 5, .07, '#f5edd8');
    }
  }

  const g2 = new THREE.Group(); scene.add(g2); flat(F2 - 40, -50, F2 + 80, 50, -.3, SKY); storey(1, g2); flush(g2);

  // жер
  flat(-95, -60, 75, 60, -.06, C.grass); flat(-60, 22, 40, 26, .0, C.path); flat(-95, 26, 75, 35, -.02, 0x6a7078);
  for (let x = -92; x < 74; x += 5) flat(x, 30.4, x + 2.4, 30.65, .0, 0xf4f1e6);
  flat(10, 13, 14, 22, .0, C.path); flat(5, 14, 14, 16, .005, C.path); flat(-60, 11.6, 7, 13.6, .0, C.path); flat(-29, -17, -25.6, 13, .0, C.path); flat(-60, -17, 40, -13.6, .0, C.path); flat(10.4, -14, 13.6, -9, .0, C.path);
  flat(-30.4, -20, -27.6, -17, .0, C.path); flat(-17.4, -20, -14.6, -17, .0, C.path); flat(-5.4, -20, -2.6, -17, .0, C.path);
  flat(11.8, 13, 12.2, 15.2, .03, 0xffc21a); flat(8.2, 14.8, 12.2, 15.2, .03, 0xffc21a); flat(8, 14.8, 8.4, 18, .05, 0xffc21a);
  const FX = -14; flat(-44 + FX, -8, -21 + FX, 9, .01, C.turf);                     // стадион
  for (const [a, b, c, d] of [[-43.5, -7.5, -21.5, -7.38], [-43.5, 8.38, -21.5, 8.5], [-43.5, -7.5, -43.38, 8.5], [-21.62, -7.5, -21.5, 8.5], [-32.56, -7.5, -32.44, 8.5]]) flat(a + FX, b, c + FX, d, .03, 0xffffff);
  for (const x of [-43.4 + FX, -21.6 + FX]) { cyl(x, .9, -1.2, .06, 1.8, 0xffffff); cyl(x, .9, 2.2, .06, 1.8, 0xffffff); box(x, 1.8, .5, .1, .1, 3.5, 0xffffff); }
  for (const [z, a, b] of [[-8.4, -58.4, -34.6], [9.4, -58.4, -34.6]]) { box((a + b) / 2, 1.5, z, b - a, .06, .06, 0x2f7a5a); box((a + b) / 2, .7, z, b - a, .06, .06, 0x2f7a5a); for (let x = a; x <= b; x += 2.4) cyl(x, .8, z, .05, 1.6, 0x2f7a5a); solid(a, z - .1, b, z + .1, true); }
  storey(0, scene);

  // Спортзал: сары панель, ағаш еден, волейбол торы
  flat(-36, -29, -22, -20, .03, 0x7f9aa5); flat(-34.6, -28.2, -23.4, -20.8, .04, 0xc9803f); wall(-36, -22, -29, true, [], 0xf0b323, true); wall(-36, -22, -20, true, [[-29, 2.4]], 0xf0b323, true); wall(-29, -20, -36, false, [], 0xf0b323); wall(-29, -20, -22, false, [], 0xf0b323);
  for (let i = 0; i < 4; i++) box(-29, .7 + i * .3, -25.5, .04, .04, 5, 0xffffff); for (const z of [-28, -23]) cyl(-29, .9, z, .05, 1.8, 0x333b40); solid(-29.1, -28.1, -28.9, -22.9, true);
  for (const x of [-35.5, -22.5]) { const e = x < -30 ? 1 : -1; box(x + e * .1, 2.2, -24.5, .08, .9, 1.4, 0xffffff); for (const z of [-25.7, -23.3]) box(x + e * .3, .6, z, .08, 1.2, .08, 0xffffff); box(x + e * .3, 1.2, -24.5, .08, .08, 2.4, 0xffffff); }
  for (const [x, z, c] of [[-31, -23, 0xe07a24], [-25.4, -26.6, 0xffffff], [-24.6, -22.4, 0x2f6fb0]]) ball(x, .26, z, .24, c); floorText(scene, 'Спортзал', -29, -21.5, 6);
  // Б корпусы: төменде оқу бөлмелері, үстінде жатақхана
  flat(-22, -29, 3, -20, .03, 0xdde6da); wall(-22, 3, -29, true, [], BR, true); wall(-22, 3, -20, true, [[-16, 2], [-4, 2]], BR, true); wall(-29, -20, 3, false, [], BR, true); wall(-29, -20, -10, false, [[-21.6, 1.6]]);
  for (const cx of [-16, -4]) { for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const x = cx - 2.6 + k * 2.4, z = -25.8 + i * 1.9; desk(x, z); if ((i + k) % 3) seats.push([x, z + .62, Math.PI]); } box(cx, 1.05, -28.75, 3.4, .95, .08, 0x1f5a48); } floorText(scene, 'Б корпусы', -14.6, -21.4, 6);

  // қоршау: қызыл темір қақпа жабық, тек КПП үйі арқылы шығады
  const RED = 0x8a1f24, fence = (a, b) => { for (const y of [1.2, .25]) box((a + b) / 2, y, 22, b - a, .07, .07, RED); for (let x = a; x <= b; x += .7) box(x, .7, 22, .06, 1.3, .06, RED); solid(a, 21.9, b, 22.1, true); };
  fence(-60, 2); fence(10, 40); for (let z = -31; z < 22; z += 1.6) box(40, .5, z, .07, 1, .07, RED); box(40, .85, -5, .07, .07, 54, RED); solid(39.9, -33, 41, 26);
  for (const x of [10.2, 13.9]) { box(x, .95, 22, .35, 1.9, .35, RED); ball(x, 2.15, 22, .26, 0xffffff); }
  // КПП үйі
  flat(2, 16, 10, 22, .03, 0xd8d0c0); wall(2, 10, 16, true, [[8.2, 1.9]], BR, true); wall(2, 10, 22, true, [[8.2, 1.9]], BR); wall(16, 22, 2, false, [], BR, true); wall(16, 22, 10, false, [], BR, true);
  flat(6.9, 16.4, 9.6, 18.4, .05, 0x2c3034); flat(6.9, 19.2, 9.6, 21.8, .05, 0x2c3034); flat(7.4, 17.1, 9, 18.3, .06, 0xffd97a);
  for (const x of [6.75, 9.65]) { box(x, .5, 18.6, .34, 1, 1.3, 0x7e858a); box(x, 1.02, 18.6, .36, .06, 1.32, 0x17191c); solid(x - .17, 17.95, x + .17, 19.25, true); } box(6.7, 1.45, 18.1, .1, .55, .3, 0x17191c); box(6.76, 1.47, 18.1, .02, .36, .2, 0x9fd0ff);
  for (const y of [.55, .95]) box(6.7, y, 20.6, .06, .06, 2.6, 0xb9c2c6); solid(6.62, 19.2, 6.78, 21.9, true);
  for (const x of [7.15, 9.25]) box(x, 1.05, 20.4, .3, 2.1, .5, 0x9aa0a4); box(8.2, 2.05, 20.4, 2.4, .28, .5, 0x9aa0a4); for (const x of [7.15, 9.25]) solid(x - .15, 20.15, x + .15, 20.65, true);
  box(5.3, .55, 19.9, .5, 1.1, 3.2, 0xffffff); solid(5.05, 18.3, 5.55, 21.5, true); for (const z of [18.6, 20.2]) box(2.25, 1.25, z, .08, .7, 1.2, 0x3a55ff); box(3.4, .8, 21.5, 1.4, 1.6, .5, 0xb5602a); solid(2.7, 21.2, 4.1, 21.8, true);
  plate(scene, 'КПП', 5.2, 16, 2.6, '#17756f', '#ffffff', 2);
  const bars = new THREE.Group(); for (const x of [-.62, .62]) { const m = new THREE.Mesh(geos[0], new THREE.MeshLambertMaterial({ color: 0xc5362b })); m.scale.set(1.2, .5, .06); m.position.set(x, .7, 0); bars.add(m); } bars.position.set(8.2, 0, 18.65); scene.add(bars);
  const lampM = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe0301f })); lampM.position.set(9.65, 1.35, 18.2); scene.add(lampM);

  // аялдама
  box(GOAL.x, 2.5, 25.1, 5, .14, 1.6, 0x1f8a80); for (const s of [-2.3, 2.3]) cyl(GOAL.x + s, 1.25, 25.5, .06, 2.5, 0x333b40); box(GOAL.x, 1.3, 25.7, 4.6, 1.5, .06, 0xa9cbd6);

  for (const p of [[4.6, 11], [2, 10.8], [19.4, 11], [22, 11.4], [16.4, 15.2], [18.6, 18.4], [24, 16.4], [-2, 16.4], [-8.5, 18], [-14.5, 16.4], [-22, 16.6], [-32, 15.4], [-42, 16], [30, 12.2],
    [-20, -11.6], [-10, -11.8], [0, -11.6], [7, -11.6], [18, -11.6], [27, -12], [36.8, -12], [7, -20], [14, -21.5], [22, -18.6], [33, -18], [-24.8, -18.8], [-38.6, -18.6], [-31.4, 5], [-31.4, -6], [36.8, 5]]) bush(...p);
  [[-10, 15.6, 1.1], [20.6, 15.6, 1.1], [28, 18.6, 1.2, 1], [36.6, 13, 1], [-18, 19, 1.1, 1], [-27, 18.6, 1], [-50, 14.6, 1.1], [10, -25, 1.1, 1], [19, -26, 1.2], [29, -26, 1.1], [36, -24, 1.2, 1], [-48, -13, 1.1], [-44, -24, 1.2, 1], [-54, -22, 1.1], [37.6, -4, 1]].forEach(t => tree(...t));
  for (const p of [[18.2, 14.2], [15, 19.4], [-14, 10.6], [-3, 10.6], [-14, -12.6], [6, -13], [24, -17.4], [-31, 11]]) lamp(...p);
  for (const p of [[-6, 10.4], [25.5, 11.4], [3, -13], [30.4, -20.6], [-38, 11], [-46, 11]]) bench(...p);
  // ағаш күркелер
  for (const [x, z] of [[15, -17.6], [25.6, -22.4]]) { flat(x - 2, z - 1.5, x + 2, z + 1.5, .03, 0xb98a5a); for (const i of [-1.8, 1.8]) for (const j of [-1.3, 1.3]) box(x + i, 1, z + j, .16, 2, .16, 0x6b4226); box(x, .45, z, 1.8, .1, .8, 0xa9713f); solid(x - .9, z - .4, x + .9, z + .4, true); }
  ball(20.4, 1.9, 16.1, .2, 0xe8d2a6); ball(20.64, 1.9, 16.1, .2, 0xe8d2a6); cone(20.52, 1.66, 16.1, .3, -.45, 0xe8d2a6);
  if (winter) {
    for (let i = 0; i < 4; i++) cone(8.6, 1.1 + i * 1.05, -23.4, 1.7 - i * .36, 1.6, i % 2 ? 0x2f7a4c : 0x276b42);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .8 + i * .22, r = 1.55 - i * .085; ball(8.6 + Math.cos(a) * r, y, -23.4 + Math.sin(a) * r, .13, [0xc5362b, 0xffc23d, 0x2f6fb0][i % 3]); }
    ball(8.6, 5.05, -23.4, .24, 0xffc23d); solid(7.5, -24.5, 9.7, -22.3);
    ball(-10.5, .55, 10.6, .6, 0xffffff); ball(-10.5, 1.35, 10.6, .42, 0xffffff); cyl(-10.5, 1.85, 10.6, .25, .35, 0xc5362b); cone(-10.5, 1.35, 11.1, .07, .3, 0xe07a24); solid(-11, 10.1, -10, 11.1, true);
  }
  flush(scene);
  floorText(scene, 'Пушкин көшесі', 8, 28.3, 12, .05, '#ffffff');
  const ay = label('Аялдама', { w: 3.6, color: '#ffffff', bg: '#17756f' }); ay.position.set(GOAL.x, 2.95, 25.9); scene.add(ay);
  const sign = label('JAMBYL INNOVATSIIALYQ KOLEDJI', { w: 10, size: 60, color: '#ffffff', bg: '#17756f' }); sign.position.set(12, 2.5, 13.35); scene.add(sign);

  // мәзірде көрінетін үстіңгі бөлік: ойын басталғанда көтеріліп жоғалады
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#ead9bb'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#d3bd97'; for (let y = 0; y < 128; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let i = 0; i < 17; i++) { g.fillStyle = '#fff'; g.fillRect(14 + i * 60, 30, 38, 66); g.fillStyle = i % 4 == 1 ? '#ffe9a6' : '#7fb4cc'; g.fillRect(18 + i * 60, 34, 14, 58); g.fillRect(35 + i * 60, 34, 13, 58); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const lam = o => new THREE.MeshLambertMaterial({ transparent: true, ...o }), upper = new THREE.Group(), face = lam({ map: tx }), side = lam({ color: 0xead9bb }), roof = lam({ color: winter ? 0xf4f8fa : 0xb4583c });
  const mk = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; upper.add(q); };
  const brown = lam({ color: 0x6d4030 }), teal = lam({ color: 0x17756f });
  mk(58.6, 4.4, 18.6, 5, 4, 0, [side, side, side, side, face, face]); mk(60, .5, 20, 5, 6.4, 0, roof);
  mk(10.6, 4.6, 5, 12, 4, 10.8, side); for (const x of [8.8, 12, 15.2]) mk(1.7, 1.9, .1, x, 4.2, 13.35, lam({ color: x === 12 ? 0xffe9a6 : 0x7fb4cc }));
  const tri = new THREE.Shape([[-6, 0], [6, 0], [0, 2.2]].map(p => new THREE.Vector2(...p))), gb = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 6, bevelEnabled: false }), side); gb.position.set(12, 6.3, 7.4); gb.castShadow = true; upper.add(gb);
  for (const e of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(6.8, .25, 6.8), roof); q.position.set(12 + e * 3.1, 7.55, 10.6); q.rotation.z = -e * .352; q.castShadow = true; upper.add(q); }
  const eye = new THREE.Mesh(new THREE.TorusGeometry(.42, .1, 8, 20), brown); eye.position.set(12, 7.15, 13.45); upper.add(eye);
  mk(11, 1.3, 1, 12, 2.6, 13.6, teal); const s2 = label('JAMBYL INNOVATSIIALYQ KOLEDJI', { w: 10.6, size: 60, color: '#ffffff' }); s2.position.set(12, 2.62, 14.15); upper.add(s2);
  mk(25.4, 9, 9.4, -9.5, 6.3, -24.5, [side, side, side, side, face, face]); mk(26.4, .5, 10.4, -9.5, 11, -24.5, brown); mk(14.6, 3, 9.6, -29, 3.3, -24.5, side); mk(15.4, .5, 10.4, -29, 5, -24.5, roof);
  mk(8.8, .3, 6.8, 6, 2.1, 19, brown); const kr = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.5, 4), brown); kr.rotation.y = Math.PI / 4; kr.scale.z = .8; kr.position.set(6, 3, 19); kr.castShadow = true; upper.add(kr);
  for (const [x, z] of [[15, -17.6], [25.6, -22.4]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.4, 4), brown); c.rotation.y = Math.PI / 4; c.scale.z = .8; c.position.set(x, 2.7, z); c.castShadow = true; upper.add(c); }
  scene.add(upper);
  return { upper, g2, bars, lampM };
}

/* ---------- көру сызығы, соқтығыс, жол іздеу ---------- */
const hit = (r, x, z, dx, dz) => { // 0..1 аралығындағы қиылысу немесе 2
  let a = 0, b = 1, t0, t1, t;
  if (dx > -1e-9 && dx < 1e-9) { if (x < r.x0 || x > r.x1) return 2; } else { t0 = (r.x0 - x) / dx; t1 = (r.x1 - x) / dx; if (t0 > t1) { t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) return 2; }
  if (dz > -1e-9 && dz < 1e-9) { if (z < r.z0 || z > r.z1) return 2; } else { t0 = (r.z0 - z) / dz; t1 = (r.z1 - z) / dz; if (t0 > t1) { t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) return 2; }
  return a;
};
let opaque;
export function ray(x, z, dx, dz) { opaque ||= walls.filter(w => !w.see); let t = 1; for (const w of opaque) { const h = hit(w, x, z, dx, dz); if (h < t) t = h; } return t; }
export function collide(p, r, extra) {
  const list = extra ? [...walls, extra] : walls;
  for (let k = 0; k < 2; k++) for (const w of list) {
    const cx = Math.max(w.x0, Math.min(p.x, w.x1)), cz = Math.max(w.z0, Math.min(p.z, w.z1)), dx = p.x - cx, dz = p.z - cz, d = dx * dx + dz * dz;
    if (d >= r * r) continue;
    if (d > 1e-8) { const l = Math.sqrt(d); p.x = cx + dx / l * r; p.z = cz + dz / l * r; }
    else { const m = [p.x - w.x0, w.x1 - p.x, p.z - w.z0, w.z1 - p.z], i = m.indexOf(Math.min(...m)); if (i == 0) p.x = w.x0 - r; else if (i == 1) p.x = w.x1 + r; else if (i == 2) p.z = w.z0 - r; else p.z = w.z1 + r; }
  }
  p.x = Math.max(B.x0 + .4, Math.min(B.x1 - .4, p.x)); p.z = Math.max(B.z0 + .4, Math.min(B.z1 - .1, p.z));
}
const S = .5, W = Math.round((B.x1 - B.x0) / S), H = Math.ceil((B.z1 - B.z0) / S), PAD = .38;
let grid, fat, prev, stamp, gen = 0, queue;
function initGrid() {
  fat = walls.map(w => ({ x0: w.x0 - PAD, z0: w.z0 - PAD, x1: w.x1 + PAD, z1: w.z1 + PAD }));
  grid = new Uint8Array(W * H); prev = new Int32Array(W * H); stamp = new Int32Array(W * H); queue = new Int32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = B.x0 + (i + .5) * S, z = B.z0 + (j + .5) * S; if (fat.some(w => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1)) grid[j * W + i] = 1; }
}
const cell = p => { const i = Math.max(0, Math.min(W - 1, Math.floor((p.x - B.x0) / S))), j = Math.max(0, Math.min(H - 1, Math.floor((p.z - B.z0) / S))); let c = j * W + i; if (!grid[c]) return c; for (let r = 1; r < 6; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H && !grid[y * W + x]) return y * W + x; } return c; };
const pos = c => ({ x: B.x0 + (c % W + .5) * S, z: B.z0 + (Math.floor(c / W) + .5) * S });
const clear = (a, b) => { for (const w of fat) if (hit(w, a.x, a.z, b.x - a.x, b.z - a.z) <= 1) return false; return true; };
export function path(from, to) {
  if (!grid) initGrid();
  const s = cell(from), e = cell(to); gen++; let h = 0, t = 0; queue[t++] = e; stamp[e] = gen; prev[e] = -1;
  while (h < t) {
    const c = queue[h++]; if (c === s) break; const x = c % W;
    for (const n of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (n >= 0 && n < W * H && !grid[n] && stamp[n] !== gen) { stamp[n] = gen; prev[n] = c; queue[t++] = n; }
  }
  if (stamp[s] !== gen) return [];
  const pts = []; for (let c = s; c !== -1; c = prev[c]) pts.push(pos(c));
  const out = []; let i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 60); while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
  return out;
}
export function blocked(x, z) { if (!grid) initGrid(); return !!grid[cellRaw(x, z)]; }
const cellRaw = (x, z) => Math.floor((z - B.z0) / S) * W + Math.floor((x - B.x0) / S);
