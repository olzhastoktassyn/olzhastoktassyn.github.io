// Колледж картасы: ғимарат, аула, стадион, көше. 2ГИС картасы бойынша, бөлмелер шартты.
import * as THREE from 'three';

export const B = { x0: -46, x1: 138, z0: -32, z1: 25.4 };
export const F2 = 100;            // екінші қабат x бойынша осынша жылжытылған
export const walls = [];          // {x0,z0,x1,z1,see} see=true: көру сызығын жаппайды
export const bushes = [];         // жасырынатын жерлер {x,z,r}
export const doors = [];          // жабық кабинеттер: ішінен мұғалім шығады
export const gate = { x0: 10, z0: 21.75, x1: 14, z1: 22.2 }; // КПП турникеті
export const KPP = { x0: 10, x1: 14, z0: 19.9, z1: 21.75, x: 12, z: 20.9, gx: 15.7, gz: 17.9 };
export const stairs = [{ x: 8, z: -7.4, ox: 8, oz: -4.4 }, { x: 35, z: 0, ox: 32.6, oz: 0 }]; // екі қабатта бірдей орында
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

// ЖОСПАР. Нақты эвакуация жоспары келгенде тек осы кестені ауыстыру керек.
// [атауы, x0, x1, жағы n/s, түрі, түсі, жабық болса кім шығады]
export const PLAN = [
  [
    ['IT-кабинет', -14, -4, 'n', 'pc', 0xdfe9ee], ['Математика', -4, 6, 'n', 'class', 0xf3e3bb], ['', 6, 10, 'n', 'stairs', 0xcfcabd], ['', 10, 14, 'n', 'pass', 0xe6e4dc], ['Асхана', 14, 27, 'n', 'cafe', 0xf2dccb], ['Кітапхана', 27, 36, 'n', 'lib', 0xe5d3bd],
    ['Медпункт', -14, -4, 's', 'closed', 0, 'duty'], ['Есеп және аудит', -4, 6, 's', 'class', 0xece2ef], ['Холл', 6, 18, 's', 'hall', 0xe6e4dc], ['Мұғалімдер', 18, 27, 's', 'closed', 0, 'duty'], ['Директор', 27, 36, 's', 'closed', 0, 'director'],
  ], [
    ['Физика', -14, -4, 'n', 'class', 0xdfe9ee], ['Химия', -4, 6, 'n', 'closed', 0, 'duty'], ['', 6, 10, 'n', 'stairs', 0xcfcabd], ['Дизайн', 10, 19, 'n', 'pc', 0xf3e3bb], ['Тарих', 19, 28, 'n', 'class', 0xe5d3bd], ['Әдіскер', 28, 36, 'n', 'closed', 0, 'duty'],
    ['Программалау', -14, -4, 's', 'pc', 0xd9ead9], ['Қазақ тілі', -4, 6, 's', 'class', 0xf2dccb], ['Мәжіліс залы', 6, 18, 's', 'assembly', 0xe9d8c6], ['Завуч', 18, 27, 's', 'closed', 0, 'zavuch'], ['Психолог', 27, 36, 's', 'closed', 0, 'duty'],
  ],
];
// студент пайда болатын жерлер
export const starts = [
  { n: 'А корпусы, 1-қабат', x: -12.2, z: -7.6 }, { n: 'А корпусы, 1-қабат', x: -2.2, z: 7.4 },
  { n: 'А корпусы, 2-қабат', x: F2 - 12.2, z: -7.6 }, { n: 'А корпусы, 2-қабат', x: F2 - 2.2, z: 7.4 }, { n: 'Мәжіліс залы, 2-қабат', x: F2 + 16.6, z: 7.6 }, { n: 'А корпусы, 2-қабат', x: F2 + 20.6, z: -7.6 },
  { n: 'Спортзал', x: -33, z: -27 }, { n: 'Б корпусы', x: -12, z: -27.4 },
];
export const GOAL = { x: -6, z: 24 };

function desk(x, z, pc) {
  box(x, .62, z, 1.3, .08, .6, 0xd9a566); box(x - .55, .3, z, .08, .6, .5, 0x8d8f95); box(x + .55, .3, z, .08, .6, .5, 0x8d8f95);
  if (pc) { box(x, .9, z - .1, .6, .4, .05, 0x20303a); }
  solid(x - .65, z - .3, x + .65, z + .3, true);
}
export const seats = []; // партада отырған студенттер
function classroom(cx, north, pc, n = 3) {
  const z0 = north ? -8.7 : 8.7, dir = north ? 1 : -1;
  box(cx + 1, 1.05, z0, 3.4, .95, .08, 0x1f5a48);
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) {
    const x = cx - 1.6 + k * 2.3, z = z0 + dir * (2.3 + r * 1.9);
    desk(x, z, pc);
    if ((r * 3 + k + Math.round(Math.abs(cx))) % 3) seats.push([x, z + dir * .62, north ? Math.PI : 0]);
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

  // А корпусының бір қабаты
  function storey(f, g) {
    const X = f * F2; flat(X - 14, -9, X + 36, 9, .02, 0xd9d3c4);
    const ext = f ? [] : [[X + 12, 2.6]];                    // сыртқа тек екі есік: басты кіреберіс және қарсысындағы
    wall(X - 14, X + 36, -9, true, ext, BR, true); wall(X - 14, X + 36, 9, true, ext, BR, true); wall(-9, 9, X - 14, false, [], BR, true); wall(-9, 9, X + 36, false, [], BR, true);
    for (const side of ['n', 's']) {
      const N = side === 'n', k = N ? -2 : 2, cuts = [], far = N ? -9 : 9; let s0 = X - 14; const segs = [];
      for (const [name, a0, b0, sd, type, col, who] of PLAN[f]) {
        if (sd !== side) continue; const a = X + a0, b = X + b0, m = (a + b) / 2;
        if (b0 < 36) wall(Math.min(k, far), Math.max(k, far), b, false);
        if (type === 'closed') {
          box(m, WH + .02, (k + far) / 2, b - a - .3, .1, 6.7, 0x7d8790); floorText(g, name, m, N ? -4.4 : 5.2, 6, WH + .12, '#ffffff');
          const mat = new THREE.Mesh(geos[0], new THREE.MeshLambertMaterial({ color: 0x8a5a36 })), rug = new THREE.Mesh(geos[0], new THREE.MeshLambertMaterial({ color: 0x8d9aa0 })), o = N ? 1 : -1;
          mat.scale.set(1.5, 1.5, .1); mat.position.set(m, .75, k + o * .18); rug.scale.set(2.2, .06, 1.1); rug.position.set(m, .05, k + o * .75); g.add(mat, rug);
          doors.push({ x: m, z: k + o * .8, a: N ? 0 : Math.PI, f, who, parts: [mat, rug], base: [0x8a5a36, 0x8d9aa0] });
        } else {
          flat(a, Math.min(k, far), b, Math.max(k, far), .03, col);
          if (name) floorText(g, name, m, N ? -4.05 : 3.3, Math.min(6, b - a - 1));
          if (type === 'hall') segs.push([a, b]); else cuts.push([type === 'pass' ? m : type === 'lib' ? a + 2.4 : m, type === 'pass' ? 3.4 : type === 'stairs' ? 2.8 : type === 'assembly' ? 2.2 : 1.8]);
          if (type === 'class' || type === 'pc') classroom(b - a < 9.5 ? m - .4 : m, N, type === 'pc');
          if (type === 'cafe') { for (const [x, z] of [[16.6, -6.6], [21, -6.6], [23.4, -4]]) { box(X + x, .7, z, 2.2, .1, 1, 0xffffff); cyl(X + x, .35, z, .12, .7, 0x8d8f95); for (const q of [-.95, .95]) box(X + x, .4, z + q, 2, .08, .35, 0xc98a4b); solid(X + x - 1.1, z - 1.1, X + x + 1.1, z + 1.1, true); } box(b - 1.1, .55, -6, 1, 1.1, 4.5, 0x1f8a80); solid(b - 1.6, -8.3, b - .6, -3.7, true); for (let i = 0; i < 5; i++) box(b - 1.1, 1.18, -7.8 + i * .9, .5, .14, .4, 0xd98a35); }
          if (type === 'lib') for (const [x, z] of [[a + 4.6, -4.6], [a + 2.2, -7], [a + 6.4, -7]]) { box(x, .75, z, 2, 1.5, .5, 0x8a5a36); for (let i = 0; i < 7; i++) box(x - .8 + i * .27, 1.62, z, .2, .3, .36, [0xc5362b, 0x2f6fb0, 0xffc23d, 0x3f7f45][i % 4]); solid(x - 1, z - .25, x + 1, z + .25); }
          if (type === 'hall') { for (const x of [8.4, 15.6]) { box(X + x, WH / 2, 4.4, .7, WH, .7, 0x1f8a80); solid(X + x - .35, 4.05, X + x + .35, 4.75); } box(X + 6.9, .5, 7, 1, 1, 2.2, 0x8a5a36); solid(X + 6.4, 5.9, X + 7.4, 8.1, true); box(X + 17.3, .4, 6.8, .8, .5, 2.6, 0x8d2f45); solid(X + 16.9, 5.5, X + 17.7, 8.1, true); }
          if (type === 'assembly') { box(X + 7.4, .25, 6, 1.8, .5, 4.4, 0x8a5a36); solid(X + 6.5, 3.8, X + 8.3, 8.2, true); for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const x = X + 10.4 + r * 1.9, z = 5 + q * 2.3; box(x, .45, z, .6, .12, 1.7, 0x8d2f45); box(x + .28, .8, z, .08, .7, 1.7, 0x8d2f45); solid(x - .3, z - .85, x + .35, z + .85, true); } }
          if (type === 'stairs') for (let i = 0; i < 6; i++) box(m, .1 + i * .17, -6.3 - i * .42, 3.2, .2 + i * .34, .42, i % 2 ? 0xb9b2a2 : 0xa59d8b);
        }
      }
      for (const [a, b] of segs) { wall(s0, a, k, true, cuts.filter(c => c[0] < a)); s0 = b; }
      wall(s0, X + 36, k, true, cuts.filter(c => c[0] > s0));
    }
    for (let i = 0; i < 5; i++) box(X + 34 + i * .4, .1 + i * .14, 0, .4, .2 + i * .28, 3.4, i % 2 ? 0xb9b2a2 : 0xa59d8b);  // шығыс баспалдақ
    floorText(g, f ? '↓ 1-қабат' : '↑ 2-қабат', X + 8, -3.2, 3.4, .09, '#17756f'); floorText(g, f ? '↓ 1-қабат' : '↑ 2-қабат', X + 32, 1.2, 3, .09, '#17756f');
    for (const x of f ? [-13, 14.6, 24.6] : [-13, 5, 24.8]) plant(X + x, x === 5 ? 1.2 : -1.2);
  }

  const g2 = new THREE.Group(); scene.add(g2); flat(F2 - 60, -50, F2 + 80, 50, -.3, SKY); storey(1, g2); flush(g2);

  // жер
  flat(-80, -60, 75, 60, -.06, C.grass);
  flat(-46, 22, 40, 26, .0, C.path); flat(-80, 26, 75, 35, -.02, 0x6a7078);
  for (let x = -76; x < 74; x += 5) flat(x, 30.4, x + 2.4, 30.65, .0, 0xf4f1e6);
  flat(10, 9, 14, 22, .0, C.path); flat(-46, 11, 12, 13, .0, C.path); flat(-18.5, -17, -15.5, 13, .0, C.path); flat(-46, -17, 40, -14, .0, C.path); flat(10.4, -14, 13.6, -9, .0, C.path);
  flat(-30.4, -20, -27.6, -17, .0, C.path); flat(-17.4, -20, -14.6, -17, .0, C.path);
  flat(-44, -8, -21, 9, .01, C.turf);
  for (const [a, b, c, d] of [[-43.5, -7.5, -21.5, -7.38], [-43.5, 8.38, -21.5, 8.5], [-43.5, -7.5, -43.38, 8.5], [-21.62, -7.5, -21.5, 8.5], [-32.56, -7.5, -32.44, 8.5]]) flat(a, b, c, d, .03, 0xffffff);
  for (const x of [-43.4, -21.6]) { cyl(x, .9, -1.2, .06, 1.8, 0xffffff); cyl(x, .9, 2.2, .06, 1.8, 0xffffff); box(x, 1.8, .5, .1, .1, 3.5, 0xffffff); }
  storey(0, scene);

  // Б корпусы мен спортзал (154а)
  flat(-36, -29, -22, -20, .03, 0xd99a55); flat(-22, -29, -10, -20, .03, 0xdde6da);
  wall(-36, -10, -29, true, [], BR, true); wall(-36, -10, -20, true, [[-29, 2.4], [-16, 2]], BR, true); wall(-29, -20, -36, false, [], BR, true); wall(-29, -20, -10, false, [], BR, true); wall(-29, -20, -22, false);
  flat(-29.06, -28.6, -28.94, -20.4, .05, 0xffffff); for (const x of [-35.4, -22.7]) { cyl(x, 1.2, -24.5, .08, 2.4, 0x333b40); box(x + (x < -30 ? .2 : -.2), 2.3, -24.5, .1, .9, 1.4, 0xffffff); solid(x - .15, -24.65, x + .15, -24.35, true); }
  for (const [x, z, c] of [[-31, -23, 0xe07a24], [-26, -26.6, 0xe07a24], [-25, -22.4, 0x2f6fb0]]) ball(x, .26, z, .24, c); box(-33.8, .12, -21.6, 2.6, .22, 1.6, 0x2f6fb0);
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { desk(-20 + k * 2.4, -25.6 + i * 2); seats.push([-20 + k * 2.4, -25 + i * 2, Math.PI]); } box(-16, 1.05, -28.75, 3.4, .95, .08, 0x1f5a48);
  floorText(scene, 'Спортзал', -29, -21.5, 6); floorText(scene, 'Б корпусы', -16, -21.4, 6);

  // қоршау мен КПП: аумақтан тек осы жерден шығады
  const fence = (a, b) => { box((a + b) / 2, .85, 22, b - a, .07, .07, 0x2b6e69); box((a + b) / 2, .3, 22, b - a, .07, .07, 0x2b6e69); for (let x = a; x <= b; x += .8) box(x, .5, 22, .07, 1, .07, 0x2b6e69); solid(a, 21.9, b, 22.1, true); };
  fence(-46, 9.8); fence(18.4, 40); for (let z = -31; z < 22; z += 1.6) box(40, .5, z, .07, 1, .07, 0x2b6e69); box(40, .85, -5, .07, .07, 54, 0x2b6e69); solid(39.9, -33, 41, 26);
  box(9.8, .9, 22, .5, 1.8, .5, 0xead9bb);
  box(16.3, 1.05, 20.7, 4, 2.1, 2.5, 0xead9bb); box(16.3, 2.18, 20.7, 4.5, .16, 3, 0x17756f); box(14.27, 1.25, 20.7, .06, .9, 1.7, 0x7fb4cc); box(16.3, 1.25, 19.42, 2.4, .9, .06, 0x7fb4cc); solid(14.3, 19.45, 18.3, 22.1);
  for (const x of [10.35, 13.95]) { box(x, .55, 21.9, .4, 1.1, .9, 0x8d9aa0); }
  flat(10.2, 19.9, 13.8, 21.4, .02, 0xffd97a);
  const kl = label('КПП', { w: 3, color: '#ffffff', bg: '#17756f', size: 100 }); kl.position.set(16.3, 2.75, 19.4); kl.scale.y = 1.5; kl.rotation.x = -.6; scene.add(kl);
  const bars = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(geos[0], new THREE.MeshLambertMaterial({ color: i % 2 ? 0xffffff : 0xc5362b })); m.scale.set(.56, .12, .12); m.position.set(-1.4 + i * .56, .95, 0); m.castShadow = true; bars.add(m); } bars.position.set(12.15, 0, 21.9); scene.add(bars);
  const lampM = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe0301f })); lampM.position.set(14.1, 2.4, 19.2); scene.add(lampM);

  // аялдама
  box(GOAL.x, 2.5, 25.1, 5, .14, 1.6, 0x1f8a80); for (const s of [-2.3, 2.3]) cyl(GOAL.x + s, 1.25, 25.5, .06, 2.5, 0x333b40); box(GOAL.x, 1.3, 25.7, 4.6, 1.5, .06, 0xa9cbd6);

  for (const p of [[7.6, 10.6], [16.6, 10.6], [19.5, 10.8], [4.5, 10.4], [-2, 15.5], [4.2, 18.6], [-8.5, 18], [21.5, 15.6], [28, 13.5], [-14.5, 16], [-24, 16.5], [-31, 14.8],
    [-12.5, -12], [-3, -12], [5.6, -12.2], [18, -12], [27, -12.4], [-7, -19], [3, -20], [13, -19.5], [22, -20], [33, -18], [-19.8, 6], [-20, -5], [36.5, -12], [-38.6, -18.6], [-22.4, -18.6]]) bush(...p);
  [[-10, 14.8, 1.1], [0, 19.5, 1], [7, 14.5, 1.2, 1], [21, 13, 1.1], [31, 17.5, 1.2, 1], [38, 12, 1], [-20, 19, 1.1, 1], [-28, 19.5, 1], [-43, 14, 1.1], [-1, -23, 1.2], [9, -25, 1.1, 1], [18, -24, 1.2], [28, -25, 1.1], [36, -24, 1.2, 1], [-42, -14, 1.1], [-41, -24, 1.2, 1], [38.4, -4, 1]].forEach(t => tree(...t));
  for (const p of [[8.6, 14], [15.4, 14.6], [-14, 10.3], [-3, 10], [-14, -13], [8, -13], [24, -17.6]]) lamp(...p);
  for (const p of [[-5, 10.2], [23.5, 11.6], [1, -13], [18, -17.8], [-24, 10.2], [-38, 10.2]]) bench(...p);
  ball(7, 1.9, 15, .2, 0xe8d2a6); ball(7.24, 1.9, 15, .2, 0xe8d2a6); cone(7.12, 1.66, 15, .3, -.45, 0xe8d2a6);
  if (winter) {
    for (let i = 0; i < 4; i++) cone(0, 1.1 + i * 1.05, -17.8, 1.7 - i * .36, 1.6, i % 2 ? 0x2f7a4c : 0x276b42);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .8 + i * .22, r = 1.55 - i * .085; ball(Math.cos(a) * r, y, -17.8 + Math.sin(a) * r, .13, [0xc5362b, 0xffc23d, 0x2f6fb0][i % 3]); }
    ball(0, 5.05, -17.8, .24, 0xffc23d); solid(-1.1, -18.9, 1.1, -16.7);
    ball(-10.5, .55, 11.2, .6, 0xffffff); ball(-10.5, 1.35, 11.2, .42, 0xffffff); cyl(-10.5, 1.85, 11.2, .25, .35, 0xc5362b); cone(-10.5, 1.35, 11.7, .07, .3, 0xe07a24); solid(-11, 10.7, -10, 11.7, true);
  }
  flush(scene);
  floorText(scene, 'Пушкин көшесі', 8, 28.3, 12, .05, '#ffffff');
  const ay = label('Аялдама', { w: 3.6, color: '#ffffff', bg: '#17756f' }); ay.position.set(GOAL.x, 2.95, 25.9); scene.add(ay);
  const sign = label('JAMBYL INNOVATSIIALYQ KOLEDJI', { w: 13, size: 60, color: '#ffffff', bg: '#17756f' }); sign.position.set(12, 2.55, 9.35); scene.add(sign);

  // мәзірде көрінетін үстіңгі бөлік: ойын басталғанда көтеріліп жоғалады
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#ead9bb'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#d3bd97'; for (let y = 0; y < 128; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let i = 0; i < 17; i++) { g.fillStyle = '#fff'; g.fillRect(14 + i * 60, 30, 38, 66); g.fillStyle = i % 4 == 1 ? '#ffe9a6' : '#7fb4cc'; g.fillRect(18 + i * 60, 34, 14, 58); g.fillRect(35 + i * 60, 34, 13, 58); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const lam = o => new THREE.MeshLambertMaterial({ transparent: true, ...o }), upper = new THREE.Group(), face = lam({ map: tx }), side = lam({ color: 0xead9bb }), roof = lam({ color: winter ? 0xf4f8fa : 0xb4583c });
  const mk = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; upper.add(q); };
  mk(50.6, 4.4, 18.6, 11, 4, 0, [side, side, side, side, face, face]); mk(52, .5, 20, 11, 6.4, 0, roof); mk(14, 1.6, 2, 12, 2.6, 10.2, lam({ color: 0x17756f }));
  mk(26.6, 3, 9.6, -23, 3.3, -24.5, [side, side, side, side, face, face]); mk(27.6, .5, 10.6, -23, 5, -24.5, roof);
  const s2 = label('JAMBYL INNOVATSIIALYQ KOLEDJI', { w: 13.4, size: 60, color: '#ffffff' }); s2.position.set(12, 2.62, 11.25); upper.add(s2); scene.add(upper);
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
