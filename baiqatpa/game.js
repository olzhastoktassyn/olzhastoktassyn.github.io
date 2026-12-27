import * as THREE from 'three';
import { API, KEY, STAFF, TICKER } from './config.js';
import { build, walls, bushes, rooms, starts, seats, GOAL, B, SKY, winter, ray, collide, path, blocked, label } from './world.js';

const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bq_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bq_' + k, JSON.stringify(v)); } catch { } } };
const touch = matchMedia('(pointer:coarse)').matches;

/* ---------- сахна ---------- */
const ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 45, 100);
const cam = new THREE.PerspectiveCamera(50, 1, .5, 200);
scene.add(new THREE.HemisphereLight(0xffffff, winter ? 0x8ea3b4 : 0xa89a78, winter ? 1.75 : 2));
const sun = new THREE.DirectionalLight(0xfff0d6, 2.1); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 }); scene.add(sun, sun.target);
const { upper } = build(scene);

let view = { h: 17, d: 10.5 };
function size() {
  const w = innerWidth, h = innerHeight, a = w / h; ren.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2)); ren.setSize(w, h, false);
  cam.aspect = a; cam.fov = a < 1 ? 58 : 46; view = a < 1 ? { h: 24, d: 12.5 } : { h: 17.5, d: 11 }; cam.updateProjectionMatrix(); homeStick();
}

/* ---------- кейіпкерлер ---------- */
const G = { body: new THREE.CapsuleGeometry(.27, .42, 4, 10), head: new THREE.SphereGeometry(.25, 14, 10), hair: new THREE.SphereGeometry(.275, 14, 8, 0, 6.3, 0, 1.75), long: new THREE.CapsuleGeometry(.2, .3, 3, 8), limb: new THREE.CapsuleGeometry(.09, .34, 3, 6), pack: new THREE.BoxGeometry(.36, .44, .2), tie: new THREE.BoxGeometry(.09, .34, .05), cap: new THREE.CylinderGeometry(.27, .29, .14, 12), brim: new THREE.BoxGeometry(.34, .04, .2), food: new THREE.ConeGeometry(.17, .18, 3), phone: new THREE.BoxGeometry(.13, .24, .04), ring: new THREE.RingGeometry(.55, .72, 28) };
const mats = {}, M = c => mats[c] ||= new THREE.MeshLambertMaterial({ color: c });
function person(o) {
  const g = new THREE.Group(), add = (geo, c, x, y, z, p = g) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const limb = (c, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); add(G.limb, c, 0, -.2, 0, p); g.add(p); return p; };
  const skin = o.skin || 0xe9bd95;
  add(G.body, o.coat, 0, .98, 0); add(G.head, skin, 0, 1.62, 0); add(G.hair, o.hair, 0, 1.66, -.03).rotation.x = -.35;
  if (o.long) add(G.long, o.hair, 0, 1.42, -.17);
  if (o.tie) { add(G.tie, 0xffffff, 0, 1.2, .245).scale.x = 2.2; add(G.tie, o.tie, 0, 1.13, .265); }
  if (o.cap) { add(G.cap, o.cap, 0, 1.85, 0); add(G.brim, o.cap, 0, 1.8, .28); }
  if (o.pack) add(G.pack, o.pack, 0, 1.06, -.32);
  add(G.phone, 0x222222, -.09, 1.65, .235).scale.setScalar(.22); add(G.phone, 0x222222, .09, 1.65, .235).scale.setScalar(.22);
  const L = limb(o.legs, -.13, .6), R = limb(o.legs, .13, .6), A = limb(o.sleeve || o.coat, -.34, 1.25), D = limb(o.sleeve || o.coat, .34, 1.25);
  if (o.item) { const it = add(o.item === 'food' ? G.food : G.phone, o.item === 'food' ? 0xe08a2c : 0x3aa0ff, .2, 1.36, .4); it.scale.setScalar(1.35); D.rotation.x = -2; }
  g.scale.setScalar(o.big || 1); scene.add(g);
  return { g, L, R, A, D, hold: !!o.item, t: rnd(0, 6), o };
}
function anim(c, v, dt) { c.t += dt * (2 + v * 2.3); const s = v > .1 ? Math.sin(c.t) * Math.min(.95, .3 + v * .12) : 0; c.L.rotation.x = s; c.R.rotation.x = -s; c.A.rotation.x = -s * .8; if (!c.hold) c.D.rotation.x = s * .8; c.g.position.y = v > .1 ? Math.abs(Math.sin(c.t)) * .05 : 0; }
const UNI = [{ coat: 0xffffff, legs: 0x1f2a44, sleeve: 0xffffff, tie: 0x1f2a44 }, { coat: 0x1f2a44, legs: 0x1f2a44, tie: 0x8d2f45 }, { coat: 0x1f2a44, legs: 0x1f2a44, sleeve: 0xffffff, tie: 0x1f2a44 }];
const HAIR = [0x1d1917, 0x2f221b, 0x3e2a1e], HOOD = [0xff7a1a, 0xe03a7a, 0x9be22d, 0xffd21f, 0x8f4be0];
const uni = () => ({ ...pick(UNI), hair: pick(HAIR), long: Math.random() < .5 });
for (const [x, z, r] of seats) { const p = person(uni()); p.g.position.set(x, -.22, z); p.g.rotation.y = r; p.L.rotation.x = p.R.rotation.x = -1.4; p.g.updateMatrixWorld(); }
const hero = person({ coat: 0xffffff, legs: 0x1f2a44, sleeve: 0xffffff, tie: 0x17756f, hair: 0x1d1917, pack: 0xffc23d });
const boss = person({ coat: 0x17756f, legs: 0x2b2b35, tie: 0xffc23d, hair: 0x2a2320 }); boss.g.visible = false;

const ringM = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color: 0xffc23d })); ringM.rotation.x = -Math.PI / 2; ringM.visible = false; scene.add(ringM);
const arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, .62], [.4, -.15], [0, .05], [-.4, -.15]].map(p => new THREE.Vector2(...p)))), new THREE.MeshBasicMaterial({ color: 0x17756f, side: 2 })); scene.add(arrow);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 5, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x29d0b8, transparent: true, opacity: .35, side: 2, depthWrite: false })); beam.position.set(GOAL.x, 2.5, GOAL.z); scene.add(beam);

let snow; if (winter) { const n = 500, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rnd(-20, 20); a[i * 3 + 1] = rnd(0, 18); a[i * 3 + 2] = rnd(-20, 20); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); snow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .13, transparent: true, opacity: .9 })); snow.frustumCulled = false; scene.add(snow); }

/* ---------- күзет ---------- */
const PATROL = {
  zavuch: [[-12, 0], [11, 0], [12, 6.5], [15, 0], [34, 0], [11, 0]],
  guard: [[12, 11], [12, 19.5], [4, 20.4], [12, 20], [20.5, 18.5], [12, 19.5]],
  director: [[30, -13], [8, -15.5], [-13, -15.5], [-17, -12], [-17, 8], [-17, -12]],
  duty: [[-28, 13], [-12, 12], [2, 12], [10, 13], [2, 12], [-12, 12]],
  duty2: [[21, -5.2], [21, 0], [31, 0], [32, -5.6], [30, -11], [32, -5.6]],
  duty3: [[-38, 20], [-38, 12], [-19.4, 11], [-38, 12]],
};
const RAYS = 26;
class Guard {
  constructor(kind, route, L) {
    this.kind = kind; this.o = STAFF[kind]; this.c = person(this.o); this.route = route.map(([x, z]) => ({ x, z })); this.L = L; this.i = Math.floor(rnd(0, route.length - 1));
    this.p = { ...this.route[this.i] }; this.a = 0; this.path = []; this.st = 'walk'; this.wait = 0; this.see = 0; this.lost = 0; this.re = 0;
    this.walk = 1.7 + L * .08; this.run = Math.min(5.3, 4.05 + L * .14); this.range = Math.min(11.5, 7.2 + L * .45); this.fov = Math.min(1.25, .95 + L * .03);
    const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3)); for (let i = 0; i < RAYS; i++) idx.push(0, i + 2, i + 1); g.setIndex(idx);
    this.cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: .42, depthWrite: false, side: 2 })); this.cone.frustumCulled = false; this.cone.renderOrder = 2; scene.add(this.cone);
    this.tag = tag(this.o.name); scene.add(this.tag);
  }
  go(to) { this.path = path(this.p, to); }
  step(dt) {
    const S2 = S, pl = S2.p; let v = 0;
    const dx = pl.x - this.p.x, dz = pl.z - this.p.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    const inCone = d < this.range && Math.abs(Math.atan2(Math.sin(ang - this.a), Math.cos(ang - this.a))) < this.fov / 2 || d < 1.3;
    const hid = S2.hidden && this.st !== 'chase' && d > .9;
    const seen = !hid && S2.safe <= 0 && inCone && ray(this.p.x, this.p.z, dx, dz) >= 1;
    if (seen) this.see += dt / (d < 2.6 ? .12 : clamp(.95 - this.L * .05, .4, 1) * (.45 + d / this.range * .6)); else this.see -= dt * .6;
    this.see = clamp(this.see, 0, 1);
    if (this.st !== 'chase' && this.see >= 1) { this.st = 'chase'; this.lost = 0; this.re = 0; S2.spotted++; sfx('alert'); say(this.o.name + ': ' + 'Тоқта!'); }
    if (this.st === 'chase') {
      this.lost = seen ? 0 : this.lost + dt; this.re -= dt;
      if (this.re <= 0 && this.lost < 1.6) { this.go(pl); this.re = .3; }
      if (this.lost > 2.6 || S2.hidden && this.lost > .5 && d > 1.6) { this.st = 'look'; this.wait = 1.8; this.see = .3; this.path = []; }
      v = this.run;
      if (d < .8 && S2.safe <= 0) { caught(this); return; }
    } else if (this.st === 'look') { this.wait -= dt; this.a += Math.sin(this.wait * 4) * dt * 2.2; if (this.wait <= 0) { this.st = 'walk'; this.go(this.route[this.i]); } }
    else if (this.wait > 0) { this.wait -= dt; this.a += Math.sin(this.wait * 2.2) * dt * 1.3; if (this.wait <= 0) { this.i = (this.i + 1) % this.route.length; this.go(this.route[this.i]); } }
    else { v = this.walk; if (!this.path.length) this.wait = rnd(.5, 1.4); if (this.see > .35) { v = 0; this.a = turn(this.a, ang, dt * 5); } }
    if (v && this.path.length) follow(this, v, dt, this.st === 'chase' ? 10 : 5); else v = 0;
    anim(this.c, v, dt); this.draw();
  }
  draw() {
    const g = this.c.g; g.position.x = this.p.x; g.position.z = this.p.z; g.rotation.y = this.a;
    const pa = this.cone.geometry.attributes.position, f = this.fov; pa.setXYZ(0, this.p.x, .1, this.p.z);
    for (let i = 0; i <= RAYS; i++) { const a = this.a - f / 2 + f * i / RAYS, dx = Math.sin(a) * this.range, dz = Math.cos(a) * this.range, t = ray(this.p.x, this.p.z, dx, dz); pa.setXYZ(i + 1, this.p.x + dx * t, .1, this.p.z + dz * t); }
    pa.needsUpdate = true; this.cone.material.color.setHex(this.st === 'chase' ? 0xe0301f : this.see > .05 ? 0xff7a1a : 0xffc23d);
    this.tag.position.set(this.p.x, 2.75, this.p.z);
  }
  kill() { scene.remove(this.c.g, this.cone, this.tag); this.cone.geometry.dispose(); }
}
function tag(t) { const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); g.font = '700 36px "Golos Text",sans-serif'; const w = Math.min(380, g.measureText(t).width + 36); g.fillStyle = '#202a35e0'; g.beginPath(); g.roundRect(192 - w / 2, 6, w, 58, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 192, 37); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, depthTest: false })); s.scale.set(3.2, .6, 1); s.renderOrder = 5; return s; }
function follow(e, v, dt, k) { let left = v * dt; while (left > 0 && e.path.length) { const t = e.path[0], dx = t.x - e.p.x, dz = t.z - e.p.z, d = Math.hypot(dx, dz); if (d > .02) e.a = turn(e.a, Math.atan2(dx, dz), dt * k); if (d <= left) { e.p.x = t.x; e.p.z = t.z; e.path.shift(); left -= d; } else { e.p.x += dx / d * left; e.p.z += dz / d * left; left = 0; } } }

/* ---------- заттар ---------- */
const SPOTS = [[21.3, -8], [30, -6.5], [17.4, -3.2], [14.5, -3], [-5.2, -3], [34, 0], [-6, 0], [8, 6], [16, 3], [25.5, 4], [34.5, 4], [-12, 3.5], [4.8, 3.5], [-13, -11], [10, -15.5], [27, -16], [-17, 0], [-32, 1], [-25, 6], [-41, -5], [-8, 14], [4, 15], [18.8, 13.5], [27, 17], [35, 8], [-22, 13], [-34, 20], [-12, 20], [24, 22.9 + .8]];
const foodG = new THREE.ConeGeometry(.42, .42, 3), paperG = new THREE.BoxGeometry(.55, .72, .06), milkG = new THREE.CylinderGeometry(.2, .24, .62, 10);
class Item {
  constructor(k, x, z) { this.k = k; this.x = x; this.z = z; this.m = new THREE.Mesh(k === 'food' ? foodG : k === 'pass' ? paperG : milkG, new THREE.MeshLambertMaterial({ color: k === 'food' ? 0xe8952f : k === 'pass' ? 0x38b6ff : 0xffffff, emissive: k === 'food' ? 0x5a2c00 : k === 'pass' ? 0x003a5c : 0x444444 })); this.m.castShadow = true; this.m.position.set(x, .8, z); scene.add(this.m); }
  kill() { scene.remove(this.m); }
}

/* ---------- күй ---------- */
let S = { mode: 'menu', t: 0 }, guards = [], items = [], kids = [], role = store.get('role', 'student'), muted = store.get('mute', false), lift = 0;
const clearAll = () => { guards.forEach(g => g.kill()); items.forEach(i => i.kill()); kids.forEach(k => scene.remove(k.c.g)); guards = []; items = []; kids = []; };

function start() {
  clearAll(); lift = Math.max(lift, .001); audio(); show(null); $('hud').hidden = false; $('msg').hidden = true;
  S = { mode: 'play', role, t: 0, score: 0, level: 1, lives: 3, passes: 0, spotted: 0, boost: 0, stam: 1, safe: 0, combo: 0, right: 0, wrong: 0, p: { x: 0, z: 0 }, a: 0, sx: 0 };
  const st = role === 'student'; hero.g.visible = st; boss.g.visible = !st; $('catch').hidden = st; beam.visible = arrow.visible = st; ringM.visible = false; $('map').hidden = false;
  if (st) level(); else teacher();
  camSnap = true; hud();
}
function level() {
  clearAll(); const L = S.level, s = starts[(L - 1) % starts.length]; S.spawn = s; S.left = 75; S.spotted = 0; place();
  const roster = [['zavuch', 'zavuch'], ['guard', 'guard']]; if (L > 1) roster.push(['director', 'director']); if (L > 2) roster.push(['duty', 'duty']); if (L > 3) roster.push(['duty', 'duty2']); if (L > 4) roster.push(['duty', 'duty3']);
  guards = roster.map(([k, r]) => new Guard(k, PATROL[r], L));
  const sp = SPOTS.filter(([x, z]) => !blocked(x, z)).sort(() => Math.random() - .5); for (let i = 0; i < 9; i++) items.push(new Item('food', ...sp.pop()));
  if (L % 2 === 0) items.push(new Item('pass', ...sp.pop())); items.push(new Item('milk', ...sp.pop()));
  say(L === 1 ? (touch ? 'Экранның сол жағын сүйреп жүр. Сары жарыққа түспе!' : 'WASD не бағыттауыш: жүру, Shift: жүгіру. Сары жарыққа түспе!') : L === 2 ? 'Директор аулаға шықты. Бұтаға жасырынуға болады' : L === 3 ? 'Кезекші мұғалім кіреберіс жолда жүр' : `${L}-сабақ: мұғалімдер сергек`);
}
function place() { S.p = { x: S.spawn[0], z: S.spawn[1] }; S.a = S.spawn[1] < 0 ? 0 : Math.PI; S.safe = 1.5; S.stam = 1; }
function caught(g) {
  if (S.mode !== 'play') return;
  if (S.passes > 0) { S.passes--; S.safe = 3; guards.forEach(x => { x.st = 'look'; x.see = 0; x.wait = 2.6; x.path = []; }); sfx('pick'); say('Анықтама көрсеттің! 3 секундың бар, қаш'); hud(); return; }
  S.lives--; S.mode = 'hold'; S.hold = 1.9; sfx('caught'); $('flash').animate([{ opacity: .9 }, { opacity: 0 }], 900); navigator.vibrate?.(120);
  big('Ұсталдың!', `${g.o.name}: «${g.o.say}»`);
  S.next = () => { if (S.lives <= 0) return finish(); place(); guards.forEach(x => { x.st = 'walk'; x.see = 0; x.wait = .5; x.path = []; }); camSnap = true; S.mode = 'play'; }; hud();
}
function escaped() {
  const clean = S.spotted === 0, bonus = 300 * S.level + Math.ceil(S.left) * 5 + (clean ? 200 : 0); S.score += bonus; S.mode = 'hold'; S.hold = 2.1; sfx('win');
  big(`+${bonus} ұпай`, clean ? 'Ешкім байқамады! +200 бонус' : 'Аялдамаға жеттің'); const done = S.level; S.next = () => { S.level++; S.done = done; level(); camSnap = true; S.mode = 'play'; hud(); }; S.done = done; hud();
}
/* мұғалім режимі */
const NODES = [[-9, -3.2], [1, -3.2], [11, -3.2], [17.3, -3], [30, -7], [25.4, -2.9], [-9, 3.4], [1, 3.4], [12, 6], [22, 4], [31, 3.6], [-12, 0], [-2, 0], [8, 0], [20, 0], [34, 0], [12, 13], [2, 12], [-12, 12], [20, 13], [-17, 4], [-30, 2], [-38, -4], [-25, 12], [-14, -15.5], [2, -15], [16, -15.5], [30, -14], [30, 15], [12, 20]].map(([x, z]) => ({ x, z }));
function kid(bad, far) {
  const o = uni(); let why = null;
  if (bad) { why = pick(['hood', 'food', 'phone']); if (why === 'hood') { const h = pick(HOOD); Object.assign(o, { coat: h, sleeve: h, legs: 0x5d7fa3, tie: null }); } else o.item = why; }
  let n = pick(NODES); for (let i = 0; i < 20 && far && dist(n, S.p) < 13; i++) n = pick(NODES);
  const k = { c: person(o), p: { x: n.x + rnd(-.4, .4), z: n.z + rnd(-.4, .4) }, a: rnd(0, 6), path: [], wait: rnd(0, 2), bad, why, v: rnd(1.3, 2), flee: 0 }; kids.push(k); return k;
}
function teacher() { S.p = { x: 12, z: 5 }; S.a = 0; S.left = 90; for (let i = 0; i < 16; i++) kid(false); for (let i = 0; i < 8; i++) kid(true, true); say('Формасыз, тамақ жеп не телефонмен жүргендерді тоқтат'); }
let target = null;
function kidStep(k, dt) {
  const d = dist(k.p, S.p); let v = k.v;
  if (k.bad && d < 5 && k.flee <= 0 && Math.random() < dt * 1.1 && ray(k.p.x, k.p.z, S.p.x - k.p.x, S.p.z - k.p.z) >= 1) { k.flee = 3; k.wait = 0; let best = NODES[0], m = -1; for (let i = 0; i < 8; i++) { const n = pick(NODES), q = dist(n, S.p); if (q > m) { m = q; best = n; } } k.path = path(k.p, best); }
  if (k.flee > 0) { k.flee -= dt; v = 4.1; }
  if (k.wait > 0) { k.wait -= dt; v = 0; if (k.wait <= 0) k.path = path(k.p, pick(NODES)); } else if (!k.path.length) { k.wait = rnd(.4, 2.5); v = 0; }
  if (v) follow(k, v, dt, 8); k.c.g.position.x = k.p.x; k.c.g.position.z = k.p.z; k.c.g.rotation.y = k.a; anim(k.c, v, dt);
}
const WHY = { hood: ['Форма қайда?', 'Ертең формамен келемін, ағай!'], food: ['Сабақта тамақ жеуге болмайды', 'Самсаны үзілісте жеймін!'], phone: ['Телефонды қалтаңа сал', 'Кешіріңіз, енді қарамаймын!'] };
function grab() {
  if (S.mode !== 'play' || S.role !== 'teacher' || !target) return; const k = target; target = null;
  scene.remove(k.c.g); kids.splice(kids.indexOf(k), 1);
  if (k.bad) { S.combo = Math.min(S.combo + 1, 8); const pts = 80 + S.combo * 20; S.score += pts; S.right++; sfx('pick'); say(`+${pts}  ${WHY[k.why][0]} «${WHY[k.why][1]}»`); const n = kid(false, true); n.p = { ...k.p }; n.a = k.a; scene.remove(kids.find(q => !q.bad && q !== n && dist(q.p, S.p) > 14)?.c.g ?? new THREE.Group()); const j = kids.findIndex(q => !q.bad && q !== n && !q.c.g.parent); if (j >= 0) kids.splice(j, 1); kid(true, true); }
  else { S.combo = 0; S.wrong++; S.score = Math.max(0, S.score - 60); sfx('caught'); say('−60  Бұл студентте бәрі дұрыс. Кешірім сұра!'); kid(false, true); }
  hud();
}
function finish() {
  S.mode = 'over'; $('hud').hidden = true; clearAll(); ringM.visible = false; const st = S.role === 'student', lv = st ? (S.done || 0) : S.right, key = 'best_' + S.role, best = store.get(key, 0);
  $('oT').textContent = st ? 'Ойын бітті' : 'Уақыт бітті'; $('oS').textContent = st ? `Сабақтан ${lv} рет қашып шықтың` : `Дұрыс: ${S.right}, қате: ${S.wrong}`; $('oScore').textContent = S.score;
  if (S.score > best) store.set(key, S.score); const mine = S.score > best && best > 0 ? 'Жеке рекорд! ' : ''; $('oRank').textContent = mine + 'Рейтингке жіберіліп жатыр…'; show('over');
  const data = { p_role: S.role, p_group: me.g, p_name: me.n, p_score: S.score, p_level: Math.min(60, lv), p_ms: Math.round(S.t * 1000) };
  const send = () => rpc('submit_score', data).then(r => { $('oRank').textContent = `${mine}Бүгін ${r.today}-орын, барлық уақытта ${r.all}-орын`; }).catch(() => { $('oRank').textContent = 'Рейтингке қосылмады. Интернетті тексеріп, осы жерді бас.'; $('oRank').onclick = () => { $('oRank').onclick = null; $('oRank').textContent = 'Қайта жіберіліп жатыр…'; send(); }; });
  if (S.score > 0) send(); else $('oRank').textContent = 'Рейтингке түсу үшін кемінде бір ұпай жина.';
}

/* ---------- негізгі цикл ---------- */
let camSnap = true, inp = { x: 0, z: 0, run: false }; const keys = {}, look = new THREE.Vector3(), eye = new THREE.Vector3();
function step(dt) {
  if (S.mode === 'hold') { S.hold -= dt; if (S.hold <= 0) { $('msg').hidden = true; S.next(); } return; }
  if (S.mode !== 'play') return;
  S.t += dt; S.left -= dt; S.safe -= dt; S.boost -= dt; const st = S.role === 'student', c = st ? hero : boss;
  let x = inp.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = inp.z + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = Math.hypot(x, z), m = Math.min(1, l);
  const want = (inp.run || keys.ShiftLeft || keys.ShiftRight) && m > .3; if (S.stam <= 0) S.tired = true; if (S.stam > .25) S.tired = false; const run = want && !S.tired;
  S.stam = clamp(S.stam + (run && S.boost <= 0 ? -dt / 2.8 : dt / 4.5), 0, 1);
  const v = m * (run ? 5.9 : 3.5) * (S.boost > 0 ? 1.15 : 1);
  if (m > .08) { S.p.x += x / l * v * dt; S.p.z += z / l * v * dt; S.a = turn(S.a, Math.atan2(x, z), dt * 14); collide(S.p, .34); }
  c.g.position.x = S.p.x; c.g.position.z = S.p.z; c.g.rotation.y = S.a; anim(c, m > .08 ? v : 0, dt);
  if (st) {
    const was = S.hidden; S.hidden = bushes.some(b => dist(b, S.p) < b.r); if (S.hidden && !was) sfx('bush'); c.g.scale.setScalar(S.hidden ? .8 : 1); c.g.visible = S.safe <= 0 || Math.floor(S.safe * 8) % 2 === 0;
    for (const g of guards) { g.step(dt); if (S.mode !== 'play') return; }
    for (let i = items.length; i--;) { const it = items[i]; it.m.rotation.y += dt * 2.5; it.m.position.y = .8 + Math.sin(S.t * 3 + i) * .1; if (dist(it, S.p) < .95) { it.kill(); items.splice(i, 1); sfx('pick'); if (it.k === 'food') S.score += 50; else if (it.k === 'pass') { S.passes++; say('Анықтама таптың: бір рет ұстаса, босатады'); } else { S.boost = 7; S.stam = 1; say('Айран іштің: 7 секунд шаршамайсың!'); } hud(); } }
    const dx = GOAL.x - S.p.x, dz = GOAL.z - S.p.z; arrow.position.set(S.p.x + dx / Math.hypot(dx, dz) * 1.5, .12, S.p.z + dz / Math.hypot(dx, dz) * 1.5); arrow.rotation.set(-Math.PI / 2, 0, Math.atan2(-dx, -dz)); beam.material.opacity = .28 + Math.sin(S.t * 4) * .1;
    if (dist(GOAL, S.p) < 1.8) return escaped();
    if (S.left <= 0) { S.left = 75; caught({ o: { name: 'Қоңырау', say: 'Уақыт бітті, сабақ аяқталды!' } }); }
  } else {
    for (const k of kids) kidStep(k, dt); target = null; let m2 = 2.3; for (const k of kids) { const d = dist(k.p, S.p); if (d < m2 && ray(S.p.x, S.p.z, k.p.x - S.p.x, k.p.z - S.p.z) >= 1) { m2 = d; target = k; } }
    ringM.visible = !!target; if (target) ringM.position.set(target.p.x, .1, target.p.z); $('catch').disabled = !target; if (S.left <= 0) return finish();
  }
  const s = Math.ceil(S.left); if (s !== S.sec) { S.sec = s; hud(); if (s <= 10 && s > 0) sfx('tick'); }
  $('stam').firstElementChild.style.transform = `scaleX(${S.stam})`; $('stam').firstElementChild.style.background = S.boost > 0 ? 'var(--sun)' : S.tired ? 'var(--red)' : 'var(--teal)';
}
function camera(dt, now) {
  if (S.mode === 'menu' || S.mode === 'over') {
    const a = Math.sin(now * .00012) * .5 + .15, por = cam.aspect < 1, r = por ? 44 : 38; look.set(por ? 12 : 4, por ? -7 : 2, 4); eye.set(12 + Math.sin(a) * r, por ? 17 : 13, 6 + Math.cos(a) * r); cam.position.copy(eye); cam.lookAt(look); sun.target.position.set(12, 0, 4); camSnap = true;
  } else { const k = camSnap ? 1 : 1 - Math.exp(-dt * 6); camSnap = false; look.x += (S.p.x - look.x) * k; look.y = 0; look.z += (S.p.z + (cam.aspect < 1 ? .8 : 0) - look.z) * k; cam.position.set(look.x, view.h, look.z + view.d); cam.lookAt(look); sun.target.position.copy(look); }
  sun.position.copy(sun.target.position).add(eye.set(-14, 26, 12));
  const goal = S.mode === 'menu' || S.mode === 'over' ? 0 : 1; lift = clamp(lift + (goal ? dt * 1.5 : -dt * 1.5), 0, 1); upper.visible = lift < 1; upper.position.y = lift * lift * 16; upper.children.forEach(m => [].concat(m.material).forEach(t => t.opacity = 1 - lift));
  if (snow) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 1.6; if (y < 0) y += 18; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(now * .001 + i) * dt * .3); } a.needsUpdate = true; snow.position.set(look.x, 0, look.z + 3); }
}
let last = 0, stop = false;
function frame(now) { if (!stop) requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!document.hidden) { step(dt); camera(dt, now); ren.render(scene, cam); leds(now); minimap(); } }

/* ---------- интерфейс ---------- */
const show = id => ['menu', 'over', 'board'].forEach(s => $(s).hidden = s !== id);
function big(t, s) { const m = $('msg'); m.textContent = t; const e = document.createElement('small'); e.textContent = s; m.append(e); m.hidden = false; }
function hud() { const st = S.role === 'student'; $('hLives').textContent = st ? '♥'.repeat(Math.max(0, S.lives)) + '♡'.repeat(3 - Math.max(0, S.lives)) + (S.passes ? ` +${S.passes}` : '') : `✓ ${S.right}`; $('hTime').textContent = `${Math.max(0, Math.ceil(S.left))} с`; $('hTime').classList.toggle('low', S.left <= 10); $('hScore').textContent = S.score + (st ? '' : S.combo > 1 ? ` ×${S.combo}` : ''); }
// жарықдиодты жүгірме жол, колледж кіреберісіндегідей
class Led {
  constructor(id) { this.c = $(id); this.o = document.createElement('canvas'); this.x = 0; this.set(TICKER.join('   •   ')); }
  set(t, once) { this.txt = t; this.once = once; const g = this.o.getContext('2d', { willReadFrequently: true }); this.o.height = 12; g.font = '400 11px Arial,"Helvetica Neue",Roboto,sans-serif'; g.letterSpacing = '1px'; this.o.width = Math.ceil(g.measureText(t).width) + 2; g.font = '400 11px Arial,"Helvetica Neue",Roboto,sans-serif'; g.letterSpacing = '1px'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, 1, 6.5); this.d = g.getImageData(0, 0, this.o.width, 12).data; this.x = once ? 0 : -20; this.hold = once ? 1.6 : 0; }
  draw(dt) {
    const r = this.c.getBoundingClientRect(); if (!r.width) return; const q = Math.min(2, devicePixelRatio), W = Math.round(r.width * q), H = Math.round(r.height * q); if (this.c.width !== W) { this.c.width = W; this.c.height = H; } const g = this.c.getContext('2d'), s = H / 14, cols = Math.floor(W / s), w = this.o.width; g.fillStyle = '#10160f'; g.fillRect(0, 0, W, H); if (this.hold > 0) this.hold -= dt; else if (!this.once || w > cols) this.x += dt * 34; if (this.x > w + 6) { if (this.once) this.set(TICKER.join('   •   ')); else this.x = -cols; }
    if (this.once && w <= cols) { this.age = (this.age || 0) + dt; if (this.age > 4.5) { this.age = 0; this.set(TICKER.join('   •   ')); return; } } const off = this.once && w <= cols ? -Math.floor((cols - w) / 2) : Math.floor(this.x); g.fillStyle = '#7dff72';
    for (let i = 0; i < cols; i++) { const x = i + off; if (x < 0 || x >= w) continue; for (let y = 0; y < 12; y++) if (this.d[(y * w + x) * 4 + 3] > 95) g.fillRect(i * s, (y + 1) * s, s * .82, s * .82); }
  }
}
const led1 = new Led('led1'), led2 = new Led('led2'); let ledT = 0; const say = t => { led2.age = 0; led2.set(t, true); };
function leds(now) { if (now - ledT < 33) return; const dt = Math.min(.1, (now - ledT) / 1000); ledT = now; if (!$('menu').hidden) led1.draw(dt); if (!$('hud').hidden) led2.draw(dt); }
const mapBase = document.createElement('canvas'); mapBase.width = 252; mapBase.height = 168; const mk = 252 / (B.x1 - B.x0), mx = x => (x - B.x0) * mk, mz = z => (z - B.z0) * mk;
{ const g = mapBase.getContext('2d'); g.fillStyle = '#fbf5e9'; g.fillRect(0, 0, 252, 168); g.fillStyle = '#9ccaa0'; g.fillRect(mx(-44), mz(-8), 23 * mk, 17 * mk); g.fillStyle = '#eadfc4'; g.fillRect(mx(-14), mz(-9), 50 * mk, 18 * mk); g.fillStyle = '#5b6470'; for (const w of walls) if (Math.max(w.x1 - w.x0, w.z1 - w.z0) > 2.2 && (!w.see || w.x1 - w.x0 > 5)) g.fillRect(mx(w.x0), mz(w.z0), Math.max(2, (w.x1 - w.x0) * mk), Math.max(2, (w.z1 - w.z0) * mk)); g.fillStyle = '#4e9463'; for (const b of bushes) { g.beginPath(); g.arc(mx(b.x), mz(b.z), 3, 0, 7); g.fill(); } }
function minimap() { if ($('hud').hidden || !S.p) return; const g = $('map').getContext('2d'); g.drawImage(mapBase, 0, 0); const dot = (p, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(mx(p.x), mz(p.z), r, 0, 7); g.fill(); }; if (S.role === 'student') { dot(GOAL, '#12b5a0', 8); for (const q of guards) dot(q.p, q.st === 'chase' ? '#e0301f' : '#e08a00', 6); } g.strokeStyle = '#fff'; g.lineWidth = 3; dot(S.p, '#1d4ed8', 7); g.stroke(); }

/* рейтинг */
async function rpc(f, b = {}) { const r = await fetch(API + f, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw Error(await r.text()); return r.json(); }
let bR = 'student', bT = 'today', back = 'menu', req = 0;
async function board() {
  $('bRole').querySelectorAll('button').forEach(b => { const on = b.dataset.r === bR; b.className = 'btn ' + (on ? 'go' : 'alt'); b.setAttribute('aria-pressed', on); }); $('bTabs').querySelector('[data-t=groups]').hidden = bR === 'teacher'; if (bR === 'teacher' && bT === 'groups') bT = 'today';
  $('bTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === bT)); const ul = $('bList'), id = ++req, note = t => { const e = document.createElement('li'); e.className = 'empty'; e.textContent = t; ul.replaceChildren(e); }; note('Жүктеліп жатыр…');
  try {
    const rows = bT === 'groups' ? await rpc('group_leaderboard') : await rpc('leaderboard', { p_role: bR, p_period: bT }); if (id !== req) return; if (!rows.length) return note('Әзірге ешкім жоқ. Бірінші бол!');
    ul.replaceChildren(...rows.map(r => { const li = document.createElement('li'), a = (t, c, p = li, n = 'span') => { const e = document.createElement(n); e.textContent = t; if (c) e.className = c; p.append(e); return e; }; a(r.pos, 'p'); const m = a(bT === 'groups' ? r.grp : r.name); a(bT === 'groups' ? `${r.players} ойыншы` : bR === 'teacher' ? '' : r.grp, '', m, 'small'); a(r.score, 's'); if (r.grp === me.g && (bT === 'groups' || r.name.toLowerCase() === me.n.toLowerCase())) li.className = 'me'; return li; }));
  } catch { if (id === req) note('Рейтинг ашылмады. Интернетті тексеріп, қайта көр.'); }
}
const openBoard = from => { back = from; bR = role; show('board'); board(); };
$('bRole').onclick = e => { if (e.target.dataset.r) { bR = e.target.dataset.r; board(); } }; $('bTabs').onclick = e => { if (e.target.dataset.t) { bT = e.target.dataset.t; board(); } };
$('openBoard').onclick = () => openBoard('menu'); $('oBoard').onclick = () => openBoard('over'); $('bClose').onclick = () => show(back);

/* мәзір */
const me = { g: store.get('g', ''), n: store.get('n', '') }; $('grp').value = me.g === 'МҰҒАЛІМ' ? '' : me.g; $('nm').value = me.n;
function setRole(r) { role = r; store.set('role', r); document.querySelectorAll('.role').forEach(b => b.setAttribute('aria-checked', b.dataset.role === r)); $('lg').hidden = r === 'teacher'; document.querySelector('.fields').style.gridTemplateColumns = r === 'teacher' ? '1fr' : ''; $('err').hidden = true; }
document.querySelectorAll('.role').forEach(b => b.onclick = () => setRole(b.dataset.role)); setRole(role);
$('form').onsubmit = e => {
  e.preventDefault(); let g = $('grp').value.toUpperCase().replace(/\s+/g, '').replace(/^(\d)([A-Z])-?(\d)$/, '$1$2-$3'); const n = $('nm').value.trim().replace(/\s+/g, ' '), bad = t => { $('err').textContent = t; $('err').hidden = false; };
  if (role === 'student' && !/^[\p{L}\d-]{2,10}$/u.test(g)) return bad('Тобыңды жаз, мысалы: 2D-2'); if (!/^\p{L}[\p{L} .'-]{1,19}$/u.test(n)) return bad('Атыңды әріппен жаз, кемінде 2 әріп');
  $('err').hidden = true; if (role === 'student') store.set('g', g); store.set('n', n); me.g = role === 'student' ? g : 'МҰҒАЛІМ'; me.n = n; document.activeElement?.blur(); start();
};
$('again').onclick = start; const menu = () => { clearAll(); ringM.visible = beam.visible = arrow.visible = false; S = { mode: 'menu', t: 0 }; $('hud').hidden = true; show('menu'); }; $('toMenu').onclick = $('quit').onclick = menu;
$('share').onclick = async () => { const d = { title: 'Байқатпа! JIHC ойыны', text: `JIHC-те ${S.score} ұпай жинадым. Сен ше?`, url: location.href.split('?')[0] }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.text + ' ' + d.url); $('share').textContent = 'Сілтеме көшірілді'; } } catch { } };

/* басқару */
function homeStick() { $('stick').style.left = '86px'; $('stick').style.top = innerHeight - 96 + 'px'; }
let sid = null, sx = 0, sy = 0;
addEventListener('pointerdown', e => { if ($('hud').hidden || e.target.closest('button') || sid !== null) return; if (e.pointerType === 'mouse' && !touch) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; $('stick').style.left = sx + 'px'; $('stick').style.top = sy + 'px'; });
addEventListener('pointermove', e => { if (e.pointerId !== sid) return; let x = e.clientX - sx, y = e.clientY - sy, l = Math.hypot(x, y), k = Math.min(1, 48 / (l || 1)); x *= k; y *= k; inp.x = x / 48; inp.z = y / 48; $('knob').style.transform = `translate(${x}px,${y}px)`; });
const up = e => { if (e.pointerId !== sid) return; sid = null; inp.x = inp.z = 0; $('knob').style.transform = ''; homeStick(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
const act = $('act'); act.onpointerdown = e => { act.setPointerCapture(e.pointerId); inp.run = true; act.classList.add('on'); }; act.onpointerup = act.onpointercancel = () => { inp.run = false; act.classList.remove('on'); };
$('catch').onpointerdown = grab; if (!touch) $('stick').hidden = true;
addEventListener('keydown', e => { if ($('hud').hidden) return; keys[e.code] = true; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); grab(); } if (e.code.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; inp.run = false; });
addEventListener('contextmenu', e => e.preventDefault());

/* дыбыс */
let ac; function audio() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }
function sfx(n) { if (muted || !ac) return; const p = { alert: [[620, 0, .1, 'square'], [880, .1, .18, 'square']], caught: [[330, 0, .16, 'sawtooth'], [240, .15, .16, 'sawtooth'], [160, .3, .35, 'sawtooth']], pick: [[660, 0, .07, 'triangle'], [990, .07, .12, 'triangle']], win: [[523, 0, .12, 'triangle'], [659, .12, .12, 'triangle'], [784, .24, .12, 'triangle'], [1047, .36, .3, 'triangle']], tick: [[1200, 0, .04, 'sine']], bush: [[180, 0, .06, 'triangle'], [150, .06, .08, 'triangle']] }[n]; for (const [f, t, d, w] of p) { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = w; o.frequency.value = f; g.gain.setValueAtTime(w === 'triangle' || w === 'sine' ? .16 : .06, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); } }
const mute = () => { $('snd').textContent = muted ? '♪̸' : '♪'; $('snd').style.opacity = muted ? .55 : 1; $('snd').setAttribute('aria-pressed', !muted); }; mute(); $('snd').onclick = () => { muted = !muted; store.set('mute', muted); mute(); };

addEventListener('resize', size); size(); beam.visible = arrow.visible = false; path({ x: 0, z: 0 }, GOAL);
document.fonts?.ready.then(() => led1.set(TICKER.join('   •   ')));
if (location.hostname === 'localhost') window.T = { get S() { return S; }, get guards() { return guards; }, get kids() { return kids; }, get items() { return items; }, get target() { return target; }, step, camera, path, follow, keys, inp, ren, scene, cam, blocked, walls, PATROL, NODES, SPOTS, starts, GOAL, halt() { stop = true; }, draw(n = 1) { for (let i = 0; i < n; i++) camera(.05, last += 50); ren.render(scene, cam); leds(last += 40); minimap(); }, hud, finish, dist, lvl(n) { S.level = n; level(); } };
requestAnimationFrame(frame);
