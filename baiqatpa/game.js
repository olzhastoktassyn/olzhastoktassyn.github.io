import * as THREE from 'three';
import { API, KEY, STAFF, TICKER } from './config.js?v=6';
import { build, walls, bushes, doors, gate, KPP, stairs, cams, F2, starts, seats, GOAL, B, SKY, winter, ray, collide, path, blocked, label } from './world.js?v=6';

const $ = id => document.getElementById(id);
// күннің қашуында кездейсоқтық бәріне бірдей: R күн нөмірінен басталады
let R = Math.random; const seed = n => { let a = n * 2654435761 >>> 0; R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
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
const { upper, g2, bars, lampM } = build(scene);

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
const uni = () => ({ ...pick(UNI), hair: pick(HAIR), long: R() < .5 });
for (const [x, z, r] of seats) { const p = person(uni()); p.g.position.set(x, -.22, z); p.g.rotation.y = r; p.L.rotation.x = p.R.rotation.x = -1.4; p.g.updateMatrixWorld(); if (x > 60) { scene.remove(p.g); g2.add(p.g); } }
const hero = person({ coat: 0xffffff, legs: 0x1f2a44, sleeve: 0xffffff, tie: 0x17756f, hair: 0x1d1917, pack: 0xffc23d });
const boss = person({ coat: 0x17756f, legs: 0x2b2b35, tie: 0xffc23d, hair: 0x2a2320 }); boss.g.visible = false;

const ringM = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color: 0xffc23d })); ringM.rotation.x = -Math.PI / 2; ringM.visible = false; scene.add(ringM);
const arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, .62], [.4, -.15], [0, .05], [-.4, -.15]].map(p => new THREE.Vector2(...p)))), new THREE.MeshBasicMaterial({ color: 0x17756f, side: 2 })); scene.add(arrow);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 5, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x29d0b8, transparent: true, opacity: .35, side: 2, depthWrite: false })); beam.position.set(GOAL.x, 2.5, GOAL.z); scene.add(beam);

let snow; if (winter) { const n = 500, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rnd(-20, 20); a[i * 3 + 1] = rnd(0, 18); a[i * 3 + 2] = rnd(-20, 20); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); snow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .13, transparent: true, opacity: .9 })); snow.frustumCulled = false; scene.add(snow); }

/* ---------- курстар: қиындық ---------- */
const COURSE = [
  { n: '1-курс', nick: 'Перваш', k: 1, walk: 1.9, run: 4.6, range: 8, fov: 1, notice: .85, time: 90, door: [13, 18], warn: 1.25, map: 99, hear: 0, look: 2.4, away: 3.2, kid: 4.1, spot: 1 },
  { n: '2-курс', nick: 'Втораш', k: 1.5, walk: 2.2, run: 4.75, range: 8.4, fov: 1.05, notice: .85, time: 75, door: [8, 13], warn: 1, map: 15, hear: 4.5, look: 2.8, away: 2.7, kid: 4.7, spot: .75 },
  { n: '3-курс', nick: 'Третьяш', k: 2, walk: 2.5, run: 5, range: 8.8, fov: 1.1, notice: .74, time: 65, door: [7, 11], warn: .9, map: 0, hear: 5.5, look: 2.8, away: 2.7, kid: 5.2, spot: .5 },
];
const DAYS = ['Дүйсенбі', 'Сейсенбі', 'Сәрсенбі', 'Бейсенбі', 'Жұма'];
const floorOf = p => p.x > 60 ? 1 : 0, onF2 = a => a.map(([x, z]) => [x + F2, z]);

/* ---------- мұғалімдер ---------- */
const PATROL = {
  hall1: [[-22.4, 0], [12, 0], [12, 7], [12, 0], [32, 0], [12, 0]], hall1b: [[32, .7], [22, 0], [10, -.6], [10, -8], [14, -8], [14, -.6]],
  hall2: onF2([[-7.6, 0], [12, .2], [32, 0], [12, .2]]), hall2b: onF2([[32, .7], [12, .2], [-7.6, .4], [-12, 0], [-10.6, 4], [-12, 0]]),
  back: [[33, -13.4], [12, -11.6], [-20, -14.6], [-27, -12], [-27, 8], [-27, -12]], front: [[-30, 12.6], [-14, 12.6], [2, 13.2], [6, 14.8], [2, 13.2], [-14, 12.6]],
  front2: [[35, 14], [24, 13.6], [17.4, 13.8], [12, 15.4], [17.4, 13.8], [24, 13.6]], bldgB: [[-34, -18.4], [-16, -18.3], [1, -18.3], [-16, -16]],
};
// [кейіпкер, маршрут, қай курстан, қай күннен]
const ROSTER = [['zavuch', 'hall1', 0, 0], ['duty', 'hall2', 0, 0], ['director', 'back', 0, 0], ['duty', 'front', 0, 2], ['duty', 'front', 1, 1], ['duty', 'bldgB', 1, 2], ['duty', 'hall2b', 1, 3], ['duty', 'front', 2, 0], ['duty', 'front2', 2, 1], ['duty', 'hall1b', 2, 3], ['duty', 'hall2b', 2, 2], ['duty', 'bldgB', 2, 2]];
const RAYS = 26;
class Guard {
  constructor(kind, route, opt = {}) {
    const C = S.C; this.o = STAFF[kind]; this.c = person(this.o); this.route = route.map(([x, z]) => ({ x, z })); this.i = opt.life ? 0 : Math.floor(rnd(0, route.length - 1));
    this.p = { ...this.route[this.i] }; this.f = floorOf(this.p); this.a = opt.a || 0; this.path = []; this.st = 'walk'; this.wait = opt.life ? .5 : 0; this.see = 0; this.lost = 0; this.re = 0; this.life = opt.life || 0; this.fixed = opt.fixed; this.t = 0; this.door = opt.door;
    this.walk = C.walk + S.day * .05; this.run = C.run + S.day * .04; this.range = (C.range + S.day * .25) * (this.fixed ? .8 : 1); this.fov = C.fov;
    const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3)); for (let i = 0; i < RAYS; i++) idx.push(0, i + 2, i + 1); g.setIndex(idx);
    this.cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: .42, depthWrite: false, side: 2 })); this.cone.frustumCulled = false; this.cone.renderOrder = 2; scene.add(this.cone);
    this.tag = tag(this.o.name); scene.add(this.tag);
  }
  go(to) { this.path = path(this.p, to); }
  home() { this.st = 'walk'; this.see = 0; this.wait = .3; this.path = []; if (this.fixed) { this.p = { ...this.route[0] }; } }
  step(dt) {
    const pl = S.p, C = S.C, near = this.f === floorOf(pl); let v = 0; this.t += dt; if (this.life) this.life -= dt;
    const dx = pl.x - this.p.x, dz = pl.z - this.p.z, d = near ? Math.hypot(dx, dz) : 999, ang = Math.atan2(dx, dz);
    const inCone = d < this.range && Math.abs(Math.atan2(Math.sin(ang - this.a), Math.cos(ang - this.a))) < this.fov / 2 || d < 1.25;
    const seen = !(S.hidden && this.st !== 'chase' && d > .9) && S.safe <= 0 && inCone && ray(this.p.x, this.p.z, dx, dz) >= 1;
    if (seen) { this.see += dt / (d < 2.6 ? .1 : C.notice * (.45 + d / this.range * .6)); S.eyes += dt; if (S.eyes > .1 && S.stealth === 2) { S.stealth = 1; hud(); } } else this.see -= dt * .6;
    this.see = clamp(this.see, 0, 1);
    if (S.noise && d < C.hear && this.st === 'walk' && !this.fixed && !S.hidden) this.a = turn(this.a, ang, dt * 4);   // жүгірген дыбысты естиді
    if (this.st !== 'chase' && this.see >= 1) { this.st = 'chase'; this.lost = 0; this.re = 0; S.stealth = 0; sfx('alert'); stick('bad', 'Тоқта!', `${this.o.name} сені көріп қойды. Қаш!`, '!', 1300); hud(); }
    if (this.st === 'chase') {
      this.lost = seen ? 0 : this.lost + dt; this.re -= dt;
      if (this.re <= 0 && this.lost < 1.8 && near) { this.go(pl); this.re = .3; }
      if (this.lost > 2.8 || S.hidden && this.lost > .5 && d > 1.6 || !near && this.lost > .4) { this.st = 'look'; this.wait = 1.8; this.see = .3; this.path = []; }
      v = this.run; if (d < .8 && S.safe <= 0) return caught(this);
    } else if (this.st === 'check') { v = this.walk * 1.7; if (!this.path.length) { this.st = 'look'; this.wait = 2.4; } }
    else if (this.st === 'look') { this.wait -= dt; this.a += Math.sin(this.wait * 4) * dt * 2.2; if (this.wait <= 0) { this.st = 'walk'; this.go(this.route[this.i]); } }
    else if (this.fixed) { if (this.path.length) v = this.walk; else if (dist(this.p, this.route[0]) > .6) this.go(this.route[0]); else { const q = this.t % (C.look + C.away); S.kLook = q < C.look || S.kAlert > 0; this.a = turn(this.a, S.kLook ? this.fixed[0] + Math.sin(this.t * 2) * .12 : this.fixed[1], dt * 5); } }
    else if (this.wait > 0) { this.wait -= dt; this.a += Math.sin(this.wait * 2.2) * dt * 1.3; if (this.wait <= 0) { this.i = (this.i + 1) % this.route.length; this.go(this.route[this.i]); } }
    else { v = this.walk; if (!this.path.length) this.wait = rnd(.4, 1.2); if (this.see > .35) { v = 0; this.a = turn(this.a, ang, dt * 5); } }
    if (v && this.path.length) follow(this, v, dt, this.st === 'chase' ? 10 : 5); else v = 0;
    anim(this.c, v, dt); this.draw(near);
  }
  draw(near = true) {
    const g = this.c.g; g.visible = this.cone.visible = this.tag.visible = near; if (!near) return; g.position.x = this.p.x; g.position.z = this.p.z; g.rotation.y = this.a;
    const pa = this.cone.geometry.attributes.position, f = this.fov; pa.setXYZ(0, this.p.x, .1, this.p.z);
    for (let i = 0; i <= RAYS; i++) { const a = this.a - f / 2 + f * i / RAYS, dx = Math.sin(a) * this.range, dz = Math.cos(a) * this.range, t = ray(this.p.x, this.p.z, dx, dz); pa.setXYZ(i + 1, this.p.x + dx * t, .1, this.p.z + dz * t); }
    pa.needsUpdate = true; this.cone.material.color.setHex(this.st === 'chase' ? 0xe0301f : this.see > .05 ? 0xff7a1a : 0xffc23d); this.tag.position.set(this.p.x, 2.75, this.p.z);
  }
  kill() { scene.remove(this.c.g, this.cone, this.tag); this.cone.geometry.dispose(); }
}
function tag(t) { const c = document.createElement('canvas'); c.width = 384; c.height = 72; const g = c.getContext('2d'); g.font = '700 36px "Golos Text",sans-serif'; const w = Math.min(380, g.measureText(t).width + 36); g.fillStyle = '#202a35e0'; g.beginPath(); g.roundRect(192 - w / 2, 6, w, 58, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 192, 37); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, depthTest: false })); s.scale.set(3.2, .6, 1); s.renderOrder = 5; return s; }
function follow(e, v, dt, k) { let left = v * dt; while (left > 0 && e.path.length) { const t = e.path[0], dx = t.x - e.p.x, dz = t.z - e.p.z, d = Math.hypot(dx, dz); if (d > .02) e.a = turn(e.a, Math.atan2(dx, dz), dt * k); if (d <= left) { e.p.x = t.x; e.p.z = t.z; e.path.shift(); left -= d; } else { e.p.x += dx / d * left; e.p.z += dz / d * left; left = 0; } } }

// бейнебақылау камералары: көк сәулеге түссең, жақын мұғалім тексеруге келеді
class Cam {
  constructor(o) { this.o = o; this.f = floorOf(o); this.t = rnd(0, 6); this.see = 0; this.cool = 0; this.range = 7 + S.course; this.fov = .62; this.p = o;
    const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3)); for (let i = 0; i < RAYS; i++) idx.push(0, i + 2, i + 1); g.setIndex(idx);
    this.cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2f7dff, transparent: true, opacity: .34, depthWrite: false, side: 2 })); this.cone.frustumCulled = false; this.cone.renderOrder = 2;
    this.b = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(.26, .24, .55), M(0xf4f6f8)), l = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), M(0x15181c)); l.position.z = .3; this.b.add(m, l); this.b.position.set(o.x, 1.95, o.z); scene.add(this.cone, this.b); }
  step(dt) {
    const near = this.f === floorOf(S.p); this.cone.visible = this.b.visible = near; if (!near) return; this.t += dt; this.cool -= dt; this.a = this.o.a + Math.sin(this.t * .8) * this.o.sw; this.b.rotation.y = this.a;
    const dx = S.p.x - this.o.x, dz = S.p.z - this.o.z, d = Math.hypot(dx, dz), on = d < this.range && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - this.a), Math.cos(Math.atan2(dx, dz) - this.a))) < this.fov / 2 && !S.hidden && S.safe <= 0 && ray(this.o.x, this.o.z, dx, dz) >= 1;
    this.see = clamp(this.see + (on ? dt / .55 : -dt), 0, 1);
    if (this.see >= 1 && this.cool <= 0) { this.cool = 7; this.see = 0; if (S.stealth === 2) S.stealth = 1; S.kAlert = 6; const g = guards.filter(g => g.f === this.f && !g.fixed && (g.st === 'walk' || g.st === 'look')).sort((a, b) => dist(a.p, S.p) - dist(b.p, S.p))[0]; if (g) { g.st = 'check'; g.go(S.p); } sfx('cam'); stick('bad', 'Камера байқады!', g ? `${g.o.name} тексеруге келе жатыр` : 'Күзетші сақтанып отыр', '!', 1500); hud(); }
    this.cone.material.color.setHex(this.cool > 5.5 || this.see > .1 ? 0xff5a2a : 0x2f7dff); fan(this.cone, this.o, this.a, this.fov, this.range);
  }
  kill() { scene.remove(this.cone, this.b); this.cone.geometry.dispose(); }
}
let eyes = [];
function fan(mesh, p, a0, f, range) { const pa = mesh.geometry.attributes.position; pa.setXYZ(0, p.x, .09, p.z); for (let i = 0; i <= RAYS; i++) { const a = a0 - f / 2 + f * i / RAYS, dx = Math.sin(a) * range, dz = Math.cos(a) * range, t = ray(p.x, p.z, dx, dz); pa.setXYZ(i + 1, p.x + dx * t, .09, p.z + dz * t); } pa.needsUpdate = true; }

// жабық кабинет: есік қызарады, сосын ішінен мұғалім шығады
const bang = tag('Есік ашылып жатыр!'); bang.visible = false; bang.scale.set(5.2, .98, 1); scene.add(bang);
const paint = (d, c) => { bang.visible = !!c; bang.position.set(d.x, 2.2, d.z > 0 ? 3.4 : -3); d.parts.forEach((m, i) => { m.material.color.setHex(c ?? d.base[i]); m.material.emissive.setHex(c ? 0x7a1208 : 0); }); };
function doorStep(dt) {
  if (S.warn) {
    S.warn.t -= dt; const d = S.warn.d; paint(d, Math.floor(S.warn.t * 9) % 2 ? 0xff4a30 : 0xffc23d);
    if (S.warn.t <= 0) { paint(d); S.warn = null; const s = d.f * F2, l = Math.max(s + (d.f ? -7.6 : -22.4), d.x - 6), q = Math.min(s + 32, d.x + 6), z = d.z > 0 ? .9 : -.9, g = new Guard(d.who, [[d.x, d.z], [R() < .5 ? l : q, z], [d.x, d.z]], { life: 10, a: d.a, door: d }); guards.push(g); sfx('door'); }
  } else if ((S.nextDoor -= dt) <= 0) {
    S.nextDoor = rnd(...S.C.door); const f = floorOf(S.p); const c = doors.filter(d => d.f === f && dist(d, S.p) < 7.5 && dist(d, S.p) > 2.6 && !guards.some(g => g.door === d));
    if (c.length && Math.abs(S.p.x - f * F2 - 5) < 29 && Math.abs(S.p.z) < 9) { S.warn = { d: pick(c), t: S.C.warn }; sfx('creak'); } else S.nextDoor = 2;
  }
  for (let i = guards.length; i--;) { const g = guards[i]; if (g.life < 0 && g.st === 'walk' && dist(g.p, g.route[0]) < 1 || g.life < -14 && g.st !== 'chase') { g.kill(); guards.splice(i, 1); } }
}

/* ---------- заттар ---------- */
const SPOTS = [[-22.4, -3.2], [-15, -3.2], [-9, -3.2], [-6.2, -3.4], [1.4, -3.2], [10, -8], [14, -8], [16.8, -3.4], [19.6, -3.2], [-22.4, 3.2], [-19, 3.2], [-9, 3.2], [-7, 3.2], [2, 3.2], [7.2, 5], [16.8, 5], [20.4, 3.4], [23.2, 3.2], [12, 3], [-17, 0], [28, .8], [9, 11.4], [-20, -14], [2, -15.4], [19, -14.6], [34, -15.6], [-27, 0], [-40, 1], [-46, -4], [-52, 5], [-12, 17], [0, 19], [17, 17.2], [33, 17.6], [-34, 19], [-34.6, -21.6], [-24, -28], [-20.6, -22], [1.8, -21.6], [-4, -22.4]];
const SPOTS2 = onF2([[-7.2, -3.2], [-1.4, -3.2], [3.8, -3.2], [7, -3.4], [16.8, -3.4], [22, -3.2], [32.8, -3.2], [-8, 3.2], [1.4, 3.2], [8, 7], [15, 7.2], [18.8, 3.2], [23.4, 3.2], [32.8, 3.2], [-10.4, 7.6], [-14, 0], [-18, 7.6], [-10.4, -7.6], [-3, 0], [24, .6]]);
const foodG = new THREE.ConeGeometry(.42, .42, 3), paperG = new THREE.BoxGeometry(.55, .72, .06), milkG = new THREE.CylinderGeometry(.2, .24, .62, 10);
const itemMesh = k => new THREE.Mesh(k === 'food' ? foodG : k === 'pass' ? paperG : milkG, new THREE.MeshLambertMaterial({ color: k === 'food' ? 0xe8952f : k === 'pass' ? 0x38b6ff : 0xffffff, emissive: k === 'food' ? 0x5a2c00 : k === 'pass' ? 0x003a5c : 0x444444 }));
class Item { constructor(k, x, z) { this.k = k; this.x = x; this.z = z; this.m = itemMesh(k); this.m.castShadow = true; this.m.position.set(x, .8, z); scene.add(this.m); } kill() { scene.remove(this.m); } }

/* ---------- күй ---------- */
let S = { mode: 'menu', t: 0 }, guards = [], items = [], kids = [], role = store.get('role', 'student'), course = store.get('course', 0), muted = store.get('mute', false), lift = 0;
const clearAll = () => { guards.forEach(g => g.kill()); items.forEach(i => i.kill()); kids.forEach(k => scene.remove(k.c.g)); eyes.forEach(e => e.kill()); eyes = []; guards = []; items = []; kids = []; if (S.warn) paint(S.warn.d); };

let D = null; // бүгінгі күн: { day, n, used }
function start(daily = false) {
  const rl = daily ? 'student' : role, cr = daily ? 1 : course; if (daily) seed(D.n); else R = Math.random;
  clearAll(); lift = Math.max(lift, .001); audio(); show(null); $('hud').hidden = false; $('stick2').hidden = true;
  S = { mode: 'play', role: rl, daily, C: COURSE[cr], course: cr, t: 0, score: 0, day: 0, done: 0, lives: daily ? 1 : 3, passes: 0, ghosts: 0, boost: 0, stam: 1, safe: 0, combo: 0, right: 0, wrong: 0, p: { x: 0, z: 0 }, a: 0, kpp: 0 };
  const st = rl === 'student'; hero.g.visible = st; boss.g.visible = !st; $('catch').hidden = st; beam.visible = arrow.visible = st; ringM.visible = false; bars.visible = st; lampM.visible = true;
  if (daily) { // әр күні басқа бастау орны, барлық орын кезекпен келеді
    const L = starts.length, q = (D.n - 1) % L, w = Math.floor((D.n - 1) / L); seed(1000 + w); const o = shuffle(starts); seed(D.n); S.route = Array(5).fill(o[q]); S.day = 1 + D.n % 3; S.tasks = Array(5).fill(pick(TASKS));
    D.used++; const pd = { day: D.day, n: D.n, g: me.g, nm: me.n, score: 0, ms: 0, stealth: 0 }; store.set('pend', [...store.get('pend', []), pd]); day();
  } else if (st) {
    const a = shuffle(starts.filter(q => q.x < 60 && q.z > -19)), b = shuffle(starts.filter(q => q.x > 60)), c = shuffle(starts.filter(q => q.z < -20)); S.route = [a[0], b[0], c[0], b[1], c[1]]; if (course) S.route = shuffle(S.route); day();
  } else teacher();
  camSnap = true; hud(); log('start');
}
const shuffle = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TASKS = [
  { t: '4 самса жина', ok: () => S.food >= 4 }, { t: '40 секундтан тез шық', ok: () => S.C.time - S.left <= 40 }, { t: 'Айран ішіп үлгер', ok: () => S.milk },
  { t: 'Бұтаға жасырынбай өт', ok: () => !S.usedBush }, { t: 'Анықтаманы тап', ok: () => S.gotPass },
];
function day() {
  clearAll(); const s = S.route[S.day], c = S.course; Object.assign(S, { spawn: s, left: S.C.time, food: 0, milk: false, usedBush: false, gotPass: false, stealth: 2, eyes: 0, fell: false, warn: null, nextDoor: rnd(4, 7), kAlert: 0, task: (S.tasks ||= shuffle(TASKS))[S.day] }); place();
  for (const [k, r, cc, dd] of ROSTER) if (cc === c && S.day >= dd || cc < c && !ROSTER.some(q => q[1] === r && q[2] === c)) if (!guards.some(g => g.key === r)) { const g = new Guard(k, PATROL[r]); g.key = r; guards.push(g); }
  guards.push(new Guard('guard', [[KPP.gx, KPP.gz]], { fixed: [Math.atan2(KPP.x - KPP.gx, KPP.z - KPP.gz), -1.5] }));
  eyes = S.course ? cams.filter(q => q.c <= S.course).map(q => new Cam(q)) : [];
  const free = a => shuffle(a.filter(([x, z]) => !blocked(x, z) && Math.hypot(x - s.x, z - s.z) > 3)), g1 = free(SPOTS), g2s = free(SPOTS2), on2 = s.x > 60, near = on2 ? g2s : g1.filter(p => (p[1] < -19) === (s.z < -20) || p[1] > 9);
  for (let i = 0; i < 8; i++) { const p = (on2 && i < 3 ? g2s : near === g2s ? g1 : near).pop(); if (p) items.push(new Item('food', ...p)); }
  const rest = g1.filter(p => !items.some(q => q.x === p[0] && q.z === p[1])); if (S.task.t.startsWith('Анық') || S.day === 2 && c < 2) items.push(new Item('pass', ...rest.pop())); items.push(new Item('milk', ...rest.pop()));
  stick('info', S.daily ? `Күннің қашуы №${D.n}` : DAYS[S.day], `${s.n}. Тапсырма: ${S.task.t}`, S.daily ? '★' : S.day + 1, 3200);
}
function place() { S.p = { x: S.spawn.x, z: S.spawn.z }; S.a = S.spawn.z < 0 ? 0 : Math.PI; S.safe = 1.5; S.stam = 1; S.kpp = 0; S.open = false; S.nav = 0; }
// ұсталған жерден КПП-ға (өтіп кетсе, аялдамаға) дейінгі жол
function toGo() {
  const len = (a, b) => { let d = 0, q = a; for (const e of [...path(a, b), b]) { d += dist(q, e); q = e; } return d; }, to = S.open ? GOAL : KPP;
  const m = floorOf(S.p) ? Math.min(...stairs.slice(1).map(q => len(S.p, q) + len({ x: q.ox, z: q.oz }, to))) : len(S.p, to); return `${S.open ? 'Аялдамаға' : 'КПП-ға'} ${Math.max(1, Math.round(m))} метр қалды`;
}
function caught(g) {
  if (S.mode !== 'play') return;
  if (S.passes > 0) { S.passes--; S.safe = 3; S.stealth = 0; guards.forEach(x => { x.st = 'look'; x.see = 0; x.wait = 2.6; x.path = []; }); sfx('pick'); stick('good', 'Анықтама құтқарды!', '3 секундың бар, қаш', '✓', 1800); hud(); return; }
  S.far = toGo(); S.lives--; S.fell = true; S.stealth = 0; S.mode = 'hold'; S.hold = 1.9; sfx('caught'); $('flash').animate([{ opacity: .9 }, { opacity: 0 }], 900); navigator.vibrate?.(120);
  stick('bad', 'Ұсталдың!', `${S.far}. ${g.o.name}: «${g.o.say}»`, '✕', 1900);
  S.next = () => { if (S.lives <= 0) return finish(); for (let i = guards.length; i--;) if (guards[i].life) { guards[i].kill(); guards.splice(i, 1); } if (S.warn) { paint(S.warn.d); S.warn = null; } place(); S.left = Math.max(S.left, S.C.time * .5); guards.forEach(x => x.home()); camSnap = true; S.mode = 'play'; }; hud();
}
// күн қорытындысы: ұпай неден жиналғаны анық көрінеді
function escaped() {
  const k = S.daily ? 1 : S.C.k, rows = [['Аялдамаға жеттің', 300], [`Қалған уақыт: ${Math.ceil(S.left)} с`, Math.ceil(S.left) * 3], [`Самса: ${S.food}`, S.food * 30]];
  const sl = S.stealth; S.ghosts = sl === 2 ? S.ghosts + 1 : 0; rows.push(sl === 2 ? ['Елес: сені ешкім көрген жоқ', 400] : sl === 1 ? ['Көзге түстің, бірақ ешкім қумады', 200] : S.fell ? ['Бүгін ұсталдың', 0] : ['Қуғыннан құтылдың', 80]);
  if (S.ghosts > 1) rows.push([`Қатарынан ${S.ghosts} күн елес`, (S.ghosts - 1) * 100]); const ok = S.task.ok(); rows.push([`Тапсырма: ${S.task.t}`, ok ? 150 : 0]);
  const sum = rows.reduce((a, q) => a + q[1], 0), total = Math.round(sum * k); if (k > 1) rows.push([`${S.C.n} коэффициенті`, '×' + k]); S.score += total; S.done = S.day + 1; S.mode = 'wait'; sfx('win');
  const stars = 1 + (sl > 0 ? 1 : 0) + (sl === 2 ? 1 : 0); $('dT').textContent = S.daily ? `Күннің қашуы №${D.n}` : DAYS[S.day]; $('dStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); $('dStars').setAttribute('aria-label', `${stars} жұлдыз`);
  $('dRows').replaceChildren(...rows.map(([t, v]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = t; b.textContent = typeof v === 'string' ? v : '+' + v; if (v === 0) li.className = 'zero'; li.append(a, b); return li; })); $('dSum').textContent = '+' + total;
  $('dGo').textContent = S.daily || S.day === 4 ? 'Нәтижені көру' : 'Келесі күн'; $('stick2').hidden = true; $('dayCard').hidden = false; hud();
}
$('dGo').onclick = () => { $('dayCard').hidden = true; if (S.daily || S.day === 4) return finish(true); S.day++; day(); camSnap = true; S.mode = 'play'; hud(); };

/* мұғалім режимі */
const N1 = [[-22, 0], [-15, 0], [-8, .6], [0, 0], [7, 0], [12, 0], [12, 7], [20, 0], [27, 0], [32, 0], [-9, -3.2], [1.6, -3.2], [-9, 3.2], [2, 3.2], [23.4, 3.2], [10, -8], [9.6, 11.2], [12, 15], [4, 13], [-12, 12.6], [-27, 4], [-40, 1], [-30, 12.6], [-14, -14.6], [4, -14.6], [20, -14.8], [32, -14.6], [28, 15], [-29, -21.6], [-16, -21.6], [-4, -21.6], [-28, -18]].map(([x, z]) => ({ x, z })), N2 = onF2([[-7, 0], [0, 0], [6, 0], [12, .2], [20, 0], [27, 0], [32, 0], [-1.4, -3.2], [22, -3.2], [1.4, 3.2], [23.4, 3.2], [12, 4], [8, 7], [-10.4, 0], [-14, 0], [-10.4, 7]]).map(([x, z]) => ({ x, z }));
const NODES = [...N1, ...N2], nodes = f => f ? N2 : N1;
const look3 = (o, why) => { if (why === 'hood') { const h = pick(HOOD); Object.assign(o, { coat: h, sleeve: h, legs: 0x5d7fa3, tie: null }); } else if (why) o.item = why; return o; };
function kid(bad, far, f = R() < .3 ? 1 : 0) {
  const why = bad ? pick(['hood', 'food', 'phone']) : null, o = look3(uni(), why), L = nodes(f); let n = pick(L); for (let i = 0; i < 20 && far && dist(n, S.p) < 12; i++) n = pick(L);
  const k = { c: person(o), f, p: { x: n.x + rnd(-.3, .3), z: n.z + rnd(-.3, .3) }, a: rnd(0, 6), path: [], wait: rnd(0, 2), bad, why, v: rnd(1.3, 2), flee: 0 }; k.c.g.position.set(k.p.x, 0, k.p.z); kids.push(k); return k;
}
function teacher() { S.p = { x: 12, z: 5 }; S.a = 0; S.left = 90; for (let i = 0; i < 17; i++) kid(false, false, i % 3 === 0 ? 1 : 0); for (let i = 0; i < 9; i++) kid(true, true, i % 3 === 0 ? 1 : 0); stick('info', 'Рейд басталды!', 'Формасыз, тамақ жеп не телефонмен жүргендерді тоқтат', '90', 3200); }
let target = null;
function kidStep(k, dt) {
  const near = k.f === floorOf(S.p), d = near ? dist(k.p, S.p) : 99; k.c.g.visible = near; let v = k.v;
  if (k.bad && d < 5.5 && k.flee <= 0 && R() < dt * (1 + S.course) && ray(k.p.x, k.p.z, S.p.x - k.p.x, S.p.z - k.p.z) >= 1) { k.flee = 3; k.wait = 0; let best = null, m = -1; for (let i = 0; i < 8; i++) { const n = pick(nodes(k.f)), q = dist(n, S.p); if (q > m) { m = q; best = n; } } k.path = path(k.p, best); }
  if (k.flee > 0) { k.flee -= dt; v = S.C.kid; }
  if (k.wait > 0) { k.wait -= dt; v = 0; if (k.wait <= 0) k.path = path(k.p, pick(nodes(k.f))); } else if (!k.path.length) { k.wait = rnd(.4, 2.5); v = 0; }
  if (v) follow(k, v, dt, 8); k.c.g.position.x = k.p.x; k.c.g.position.z = k.p.z; k.c.g.rotation.y = k.a; anim(k.c, v, dt);
}
const WHY = { hood: ['Формасыз жүр', '«Ертең формамен келемін, ағай!»'], food: ['Сабақта тамақ жеп жүр', '«Самсаны үзілісте жеймін!»'], phone: ['Телефонмен жүр', '«Кешіріңіз, енді қарамаймын!»'] };
function grab() {
  if (S.mode !== 'play' || S.role !== 'teacher' || !target) return; const k = target, f = k.f; target = null; scene.remove(k.c.g); kids.splice(kids.indexOf(k), 1);
  if (k.bad) {
    S.combo = Math.min(S.combo + 1, 8); const pts = Math.round((80 + S.combo * 20) * S.C.k); S.score += pts; S.right++; sfx('pick'); stick('good', `Дұрыс! +${pts}`, `${WHY[k.why][0]}. ${WHY[k.why][1]}`, '✓', 1700); const n = kid(false, false, f); n.p = { ...k.p }; n.a = k.a;
    const j = kids.findIndex(q => !q.bad && q !== n && (q.f !== f || dist(q.p, S.p) > 14)); if (j >= 0) { scene.remove(kids[j].c.g); kids.splice(j, 1); } kid(true, true, R() < .65 ? f : 1 - f);
  } else { S.combo = 0; S.wrong++; const m = 60 + S.course * 40; S.score = Math.max(0, S.score - m); sfx('caught'); $('flash').animate([{ opacity: .6 }, { opacity: 0 }], 500); stick('bad', `Қате! −${m}`, 'Бұл студентте бәрі дұрыс: формада, қолы бос', '✕', 2000); kid(false, true, f); }
  hud();
}
function finish(won) {
  log('end'); if (S.daily) return finishDaily(won);
  S.mode = 'over'; $('hud').hidden = true; clearAll(); ringM.visible = false; const st = S.role === 'student', lv = st ? S.done : S.right, key = 'best2_' + S.role, best = store.get(key, 0);
  $('oT').textContent = !st ? 'Уақыт бітті' : won === true ? 'Аптаны бітірдің!' : 'Ойын бітті'; $('oS').textContent = st ? `${S.C.n} (${S.C.nick}): 5 күннен ${lv} күн${won === true ? '' : '. ' + (S.far || '')}` : `${S.C.n}. Дұрыс: ${S.right}, қате: ${S.wrong}`; $('oScore').textContent = S.score;
  if (S.score > best) store.set(key, S.score); const mine = S.score > best && best > 0 ? 'Жеке рекорд! ' : ''; $('oRank').onclick = null; $('oRank').textContent = mine + 'Рейтингке жіберіліп жатыр…'; $('again').hidden = false; $('again').textContent = 'Қайта ойнау'; show('over'); if (!touch) $('again').focus();
  const data = { p_role: S.role, p_group: me.g, p_name: me.n, p_score: S.score, p_level: Math.min(60, lv), p_ms: Math.round(S.t * 1000), p_course: S.course + 1 };
  const send = () => rpc('submit_score2', data).then(r => { $('oRank').textContent = `${mine}Бүгін ${r.today}-орын, барлық уақытта ${r.all}-орын`; }).catch(() => { $('oRank').textContent = 'Рейтингке қосылмады. Интернетті тексеріп, осы жерді бас.'; $('oRank').onclick = () => { $('oRank').onclick = null; $('oRank').textContent = 'Қайта жіберіліп жатыр…'; send(); }; });
  if (S.score > 0) send(); else $('oRank').textContent = 'Рейтингке түсу үшін кемінде бір ұпай жина.';
}

// жіберілмеген нәтиже телефонда сақталады; әрекет басталғанда-ақ есептеледі
let sending = null;
const flush = () => sending ||= (async () => { let res = null; await null; try { for (let q; (q = store.get('pend', [])[0]);) { try { res = await rpc('submit_daily', { p_day: q.day, p_device: dev, p_group: q.g, p_name: q.nm, p_score: q.score, p_ms: q.ms, p_stealth: q.stealth }); } catch (e) { if (!/bad (day|group|name|score)/.test(e.message)) throw e; res = null; } store.set('pend', store.get('pend', []).slice(1)); } return res; } finally { sending = null; } })();
function endDaily() { const a = store.get('pend', []), q = a[a.length - 1]; if (q && S.score > 0) { Object.assign(q, { score: Math.min(1500, S.score), ms: Math.round(S.t * 1000), stealth: S.stealth }); store.set('pend', a); } }
function finishDaily(won) {
  endDaily(); S.mode = 'over'; $('hud').hidden = true; clearAll(); const left = Math.max(0, 3 - D.used); $('oT').textContent = won ? 'Қашып кеттің!' : 'Ұсталдың'; $('oS').textContent = `Күннің қашуы №${D.n}${won ? '' : '. ' + S.far}`; $('oScore').textContent = S.score;
  $('again').hidden = !left; $('again').textContent = `Тағы көру (${left} әрекет қалды)`; show('over'); if (!touch && left) $('again').focus(); $('oRank').onclick = null; $('oRank').textContent = 'Рейтингке жіберіліп жатыр…';
  const end = left ? '' : ' Ертең жаңа маршрут болады.';
  const send = () => flush().then(q => { $('oRank').textContent = (!q ? 'Нәтиже қабылданбады.' : q.best ? `Бүгінгі үздігің ${q.best}: ${q.total} ойыншының ішінде ${q.pos}-орын.` : 'Әзірге ұпай жоқ: аялдамаға жетсең, рейтингке түсесің.') + end; }).catch(() => { $('oRank').textContent = 'Нәтиже жіберілмеді. Интернетті тексеріп, осы жерді бас.'; $('oRank').onclick = () => { $('oRank').onclick = null; $('oRank').textContent = 'Қайта жіберіліп жатыр…'; send(); }; }); send();
}

/* ---------- негізгі цикл ---------- */
let camSnap = true, inp = { x: 0, z: 0, run: false }; const keys = {}, look = new THREE.Vector3(), eye = new THREE.Vector3();
function step(dt) {
  if (S.mode === 'hold') { S.hold -= dt; if (S.hold <= 0) S.next(); return; }
  if (S.mode !== 'play') return;
  S.t += dt; S.left -= dt; S.safe -= dt; S.boost -= dt; const st = S.role === 'student', c = st ? hero : boss;
  let x = inp.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = inp.z + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = Math.hypot(x, z), m = Math.min(1, l);
  const want = (inp.run || keys.ShiftLeft || keys.ShiftRight) && m > .3; if (S.stam <= 0) S.tired = true; if (S.stam > .25) S.tired = false; const run = S.noise = want && !S.tired;
  S.stam = clamp(S.stam + (run && S.boost <= 0 ? -dt / 2.8 : dt / 4.5), 0, 1);
  const v = m * (run ? 5.9 : 3.5) * (S.boost > 0 ? 1.15 : 1);
  if (m > .08) { S.p.x += x / l * v * dt; S.p.z += z / l * v * dt; S.a = turn(S.a, Math.atan2(x, z), dt * 14); collide(S.p, .34, st && !S.open ? gate : null); }
  for (const q of stairs) if (Math.abs(S.p.x - q.x) < .95 && Math.abs(S.p.z - q.z) < .9) { S.p = { x: q.ox, z: q.oz }; S.safe = Math.max(S.safe, .5); S.nav = 0; camSnap = true; sfx('bush'); break; }
  c.g.position.x = S.p.x; c.g.position.z = S.p.z; c.g.rotation.y = S.a; anim(c, m > .08 ? v : 0, dt);
  if (st) {
    const was = S.hidden; S.hidden = bushes.some(b => dist(b, S.p) < b.r); if (S.hidden && !was) sfx('bush'); if (S.hidden) S.usedBush = true; c.g.scale.setScalar(S.hidden ? .8 : 1); c.g.visible = S.safe <= 0 || Math.floor(S.safe * 8) % 2 === 0;
    S.kAlert -= dt; for (const e of eyes) e.step(dt); doorStep(dt); for (const g of [...guards]) { g.step(dt); if (S.mode !== 'play') return; }
    kppStep(dt);
    for (let i = items.length; i--;) { const it = items[i]; it.m.rotation.y += dt * 2.5; it.m.position.y = .8 + Math.sin(S.t * 3 + i) * .1; if (dist(it, S.p) < .95) { it.kill(); items.splice(i, 1); sfx('pick'); if (it.k === 'food') S.food++; else if (it.k === 'pass') { S.passes++; S.gotPass = true; stick('good', 'Анықтама таптың!', 'Бір рет ұстаса, босатады', '✓', 1700); } else { S.boost = 7; S.stam = 1; S.milk = true; stick('good', 'Айран іштің!', '7 секунд шаршамай жүгіресің', '✓', 1700); } hud(); } }
    navStep(dt); beam.material.opacity = .28 + Math.sin(S.t * 4) * .1;
    if (dist(GOAL, S.p) < 1.8) return escaped();
    if (S.left <= 0) { S.left = S.C.time * .5; S.passes = 0; caught({ o: { name: 'Қоңырау', say: 'Уақыт бітті, сабақ аяқталды!' } }); }
  } else {
    for (const k of kids) kidStep(k, dt); target = null; let m2 = 2.3; for (const k of kids) { const d = dist(k.p, S.p); if (d < m2 && ray(S.p.x, S.p.z, k.p.x - S.p.x, k.p.z - S.p.z) >= 1) { m2 = d; target = k; } }
    ringM.visible = !!target; if (target) ringM.position.set(target.p.x, .1, target.p.z); $('catch').disabled = !target; if (S.left <= 0) return finish();
  }
  const s = Math.ceil(S.left); if (s !== S.sec) { S.sec = s; hud(); if (s <= 10 && s > 0) sfx('tick'); }
  $('stam').firstElementChild.style.transform = `scaleX(${S.stam})`; $('stam').firstElementChild.style.background = S.boost > 0 ? 'var(--sun)' : S.tired ? 'var(--red)' : 'var(--teal)';
}
// КПП: сары алаңда қозғалмай тұрып картаны оқыту керек
function kppStep(dt) {
  const p = S.p, on = p.x > KPP.x0 && p.x < KPP.x1 && p.z > KPP.z0 && p.z < KPP.z1; lampM.material.color.setHex(S.kLook ? 0xe0301f : 0x35c759);
  if (!S.open) { S.kpp = on ? S.kpp + dt / (1.1 + S.course * .2) : 0; if (S.kpp >= 1) { S.open = true; sfx('beep'); stick('good', 'Бет танылды', 'Жасыл жанды: рамкадан өтіп, аялдамаға жүгір', '✓', 1500); } }
  else if (p.z < 15) { S.open = false; S.kpp = 0; }
  bars.scale.x = S.open ? Math.max(.12, bars.scale.x - dt * 5) : Math.min(1, bars.scale.x + dt * 5); if (S.open) lampM.material.color.setHex(0x35c759);
  $('kpp').hidden = !(on && !S.open); $('kpp').firstElementChild.style.width = Math.min(100, S.kpp * 100) + '%';
}
function navStep(dt) {
  if ((S.nav -= dt) <= 0) { S.nav = .4; const f = floorOf(S.p); let to = S.open || S.p.z > 22.3 ? GOAL : KPP; if (f) to = stairs.slice(1).sort((a, b) => dist(a, S.p) - dist(b, S.p))[0]; const w = path(S.p, to); let q = w.find(e => dist(e, S.p) > 1.6) || to; S.dir = Math.atan2(q.x - S.p.x, q.z - S.p.z); }
  S.da = turn(S.da ?? S.dir, S.dir, dt * 9); arrow.position.set(S.p.x + Math.sin(S.da) * 1.5, .12, S.p.z + Math.cos(S.da) * 1.5); arrow.rotation.set(-Math.PI / 2, 0, S.da + Math.PI);
}
function camera(dt, now) {
  const menuish = S.mode === 'menu' || S.mode === 'over';
  if (menuish) {
    const a = Math.sin(now * .00012) * .5 + .15, por = cam.aspect < 1, r = por ? 44 : 38; look.set(por ? 12 : 4, por ? -7 : 2, 4); eye.set(12 + Math.sin(a) * r, por ? 17 : 13, 6 + Math.cos(a) * r); cam.position.copy(eye); cam.lookAt(look); sun.target.position.set(12, 0, 4); camSnap = true;
  } else { const k = camSnap ? 1 : 1 - Math.exp(-dt * 6); camSnap = false; look.x += (S.p.x - look.x) * k; look.y = 0; look.z += (S.p.z + (cam.aspect < 1 ? .8 : 0) - look.z) * k; cam.position.set(look.x, view.h, look.z + view.d); cam.lookAt(look); sun.target.position.copy(look); }
  g2.visible = !menuish && floorOf(S.p) === 1;
  sun.position.copy(sun.target.position).add(eye.set(-14, 26, 12));
  lift = clamp(lift + (menuish ? -dt * 1.5 : dt * 1.5), 0, 1); upper.visible = lift < 1; upper.position.y = lift * lift * 16; if (lift < 1) upper.children.forEach(m => [].concat(m.material).forEach(t => t.opacity = 1 - lift));
  if (snow) { snow.visible = !g2.visible; const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 1.6; if (y < 0) y += 18; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(now * .001 + i) * dt * .3); } a.needsUpdate = true; snow.position.set(look.x, 0, look.z + 3); }
}
let last = 0, stop = false;
function frame(now) { if (!stop) requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!document.hidden) { step(dt); camera(dt, now); ren.render(scene, cam); leds(now); minimap(); } }

/* ---------- интерфейс ---------- */
const show = id => { ['menu', 'over', 'board', 'how'].forEach(s => $(s).hidden = s !== id); if (id) $('dayCard').hidden = true; };
// стикер: экран ортасындағы үлкен хабарлама
let stT; function stick(kind, t, s, ic, ms = 1800) { const e = $('stick2'); clearTimeout(stT); e.className = kind; $('sI').textContent = ic; $('sT').textContent = t; $('sS').textContent = s; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; stT = setTimeout(() => e.hidden = true, ms); }
const ST = ['Көрінді', 'Байқалды', 'Елес'];
function hud() { const st = S.role === 'student', n = Math.max(0, S.lives); $('hLives').textContent = st ? '♥'.repeat(n) + '♡'.repeat((S.daily ? 1 : 3) - n) + (S.passes ? ` +${S.passes}` : '') : `✓ ${S.right}`; $('hTime').textContent = `${Math.max(0, Math.ceil(S.left))} с`; $('hTime').classList.toggle('low', S.left <= 10); $('hScore').textContent = S.score + (st ? '' : S.combo > 1 ? ` ×${S.combo}` : ''); $('hSub').hidden = !st; if (st) { $('hDay').textContent = S.daily ? `Күннің қашуы №${D.n}` : `${S.C.n} · ${DAYS[S.day]}`; $('hSt').textContent = ST[S.stealth]; $('hSt').className = 'chip st' + S.stealth; $('hFood').textContent = `Самса ${S.food}`; } }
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
const led1 = new Led('led1'); let ledT = 0;
function leds(now) { if (now - ledT < 33) return; const dt = Math.min(.1, (now - ledT) / 1000); ledT = now; if (!$('menu').hidden) led1.draw(dt); }
const mk = 252 / 100, mx = x => (x + 60) * mk, mz = z => (z + 32) * mk + 10, maps = [0, 1].map(f => {
  const c = document.createElement('canvas'); c.width = 252; c.height = 168; const g = c.getContext('2d'), X = f * F2; g.fillStyle = f ? '#dfe6ea' : '#fbf5e9'; g.fillRect(0, 0, 252, 168); if (!f) { g.fillStyle = '#9ccaa0'; g.fillRect(mx(-58), mz(-8), 23 * mk, 17 * mk); }
  g.fillStyle = '#eadfc4'; g.fillRect(mx(-24), mz(-9), 58 * mk, 18 * mk); g.fillStyle = '#5b6470'; for (const w of walls) if ((w.x0 > 60) === !!f && Math.max(w.x1 - w.x0, w.z1 - w.z0) > 1.4 && (!w.see || w.x1 - w.x0 > 5)) g.fillRect(mx(w.x0 - X), mz(w.z0), Math.max(2, (w.x1 - w.x0) * mk), Math.max(2, (w.z1 - w.z0) * mk));
  g.fillStyle = '#4e9463'; for (const b of bushes) if ((b.x > 60) === !!f) { g.beginPath(); g.arc(mx(b.x - X), mz(b.z), 3, 0, 7); g.fill(); } g.fillStyle = '#17756f'; for (const q of stairs) if ((q.x > 60) === !!f) g.fillRect(mx(q.x - X) - 4, mz(q.z) - 4, 8, 8); g.font = '700 20px sans-serif'; g.fillText(f ? '2-қабат' : '1-қабат', 6, 20); return c;
});
function minimap() { if ($('hud').hidden || !S.p) return; const f = floorOf(S.p), X = f * F2, g = $('map').getContext('2d'); g.drawImage(maps[f], 0, 0); const dot = (p, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(mx(p.x - X), mz(p.z), r, 0, 7); g.fill(); }; if (S.role === 'student') { if (!f) dot(GOAL, '#12b5a0', 8); for (const q of eyes) if (q.f === f) dot(q.o, '#2f7dff', 4); for (const q of guards) if (q.f === f && (q.st === 'chase' || dist(q.p, S.p) < S.C.map)) dot(q.p, q.st === 'chase' ? '#e0301f' : '#e08a00', 6); } g.strokeStyle = '#fff'; g.lineWidth = 3; dot(S.p, '#1d4ed8', 7); g.stroke(); }

/* рейтинг */
async function rpc(f, b = {}) { const r = await fetch(API + f, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw Error(await r.text()); return r.status === 204 ? null : r.json(); }
// ойынға қанша адам қайтып келетінін санау: тек кездейсоқ нөмір, аты-жөні жіберілмейді
const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16)), dev = store.get('dev', '') || uuid(); store.set('dev', dev);
function log(ev) { if (location.hostname === 'localhost') return; const g = ev !== 'open'; rpc('log_event', { p_device: dev, p_ev: ev, p_mode: g ? S.daily ? 'daily' : S.role : '', p_course: g ? S.course + 1 : 0, p_level: g ? S.role === 'teacher' ? S.right : S.done : 0, p_score: g ? S.score : 0 }).catch(() => { }); }
let bR = 'student', bT = 'today', back = 'menu', req = 0;
async function board() {
  $('bRole').querySelectorAll('button').forEach(b => { const on = b.dataset.r === bR; b.className = 'btn ' + (on ? 'go' : 'alt'); b.setAttribute('aria-pressed', on); }); const th = bR === 'teacher'; $('bTabs').querySelectorAll('[data-t=daily],[data-t=league]').forEach(b => b.hidden = th); if (th && (bT === 'daily' || bT === 'league')) bT = 'today'; const lg = bT === 'league', dl = bT === 'daily'; $('bNote').textContent = lg ? 'Күннің қашуынан жиналады, дүйсенбіде бәрі нөлден басталады. Топтың ең үздік 5 ойыншысының ұпайы қосылып, 5-ке бөлінеді.' : dl ? 'Бүгін бәріне бірдей маршрут, әркімге 3 әрекет. Ең үздігі саналады.' : ''; $('bNote').hidden = !lg && !dl;
  $('bTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === bT)); const ul = $('bList'), id = ++req, note = t => { const e = document.createElement('li'); e.className = 'empty'; e.textContent = t; ul.replaceChildren(e); }; note('Жүктеліп жатыр…');
  try {
    const rows = lg ? await rpc('group_league', { p_ago: 0 }) : dl ? await rpc('daily_board') : await rpc('leaderboard2', { p_role: bR, p_period: bT }); if (id !== req) return; if (lg && champ?.last) $('bNote').textContent = `Өткен аптаның жеңімпазы: ${gName(champ.grp)}. ` + $('bNote').textContent; if (!rows.length) return note('Әзірге ешкім жоқ. Бірінші бол!');
    ul.replaceChildren(...rows.map(r => { const li = document.createElement('li'), a = (t, c, p = li, n = 'span') => { const e = document.createElement(n); e.textContent = t; if (c) e.className = c; p.append(e); return e; }; a(r.pos, 'p'); const m = a(lg ? gName(r.grp) : r.name); a(lg ? `${r.players} ойыншы` : dl ? gName(r.grp) + (r.stealth === 2 ? ', Елес' : '') : `${bR === 'teacher' ? '' : r.grp + ', '}${r.course}-курс`, '', m, 'small'); a(lg ? r.points : r.score, 's'); if (r.grp === me.g && (lg || r.name.toLowerCase() === me.n.toLowerCase())) li.className = 'me'; return li; }));
  } catch { if (id === req) note('Рейтинг ашылмады. Интернетті тексеріп, қайта көр.'); }
}
const gName = g => g === 'МҰҒАЛІМ' ? 'Мұғалімдер' : g;
const openBoard = (from, t) => { back = from; bR = t ? 'student' : role; if (t) bT = t; show('board'); board(); };
$('bRole').onclick = e => { if (e.target.dataset.r) { bR = e.target.dataset.r; board(); } }; $('bTabs').onclick = e => { if (e.target.dataset.t) { bT = e.target.dataset.t; board(); } };
$('openBoard').onclick = () => openBoard('menu'); $('oBoard').onclick = () => openBoard('over', S.daily ? 'daily' : ''); $('bClose').onclick = () => show(back);

/* мәзір */
const me = { g: store.get('g', ''), n: store.get('n', '') }; $('grp').value = me.g === 'МҰҒАЛІМ' ? '' : me.g; $('nm').value = me.n;
function setRole(r) { role = r; store.set('role', r); document.querySelectorAll('.role').forEach(b => b.setAttribute('aria-checked', b.dataset.role === r)); $('lg').hidden = r === 'teacher'; document.querySelector('.fields').style.gridTemplateColumns = r === 'teacher' ? '1fr' : ''; $('err').hidden = true; }
document.querySelectorAll('.role').forEach(b => b.onclick = () => setRole(b.dataset.role)); setRole(role);
function enter() {
  let g = $('grp').value.toUpperCase().replace(/\s+/g, '').replace(/^(\d)([A-Z])-?(\d)$/, '$1$2-$3'); const n = $('nm').value.trim().replace(/\s+/g, ' '), bad = t => { $('err').textContent = t; $('err').hidden = false; return false; };
  if (role === 'student' && !/^[\p{L}\d-]{2,10}$/u.test(g)) return bad('Тобыңды жаз, мысалы: 2D-2'); if (!/^\p{L}[\p{L} .'-]{1,19}$/u.test(n)) return bad('Атыңды әріппен жаз, кемінде 2 әріп');
  $('err').hidden = true; if (role === 'student') store.set('g', g); store.set('n', n); me.g = role === 'student' ? g : 'МҰҒАЛІМ'; me.n = n; document.activeElement?.blur(); return true;
}
$('form').onsubmit = e => { e.preventDefault(); if (enter()) seenHow[role] ? start() : openHow(() => start()); };
const dayN = d => Math.round((Date.parse(d) - Date.parse('2026-12-30')) / 864e5);
async function daily() {
  if ($('daily').disabled) return; $('daily').disabled = true;
  try {
    await flush(); const q = await rpc('daily_state', { p_group: me.g, p_name: me.n }); D = { day: q.day, n: dayN(q.day), used: q.used };
    if (D.used >= 3) { openBoard('menu', 'daily'); $('bNote').textContent = 'Бүгінгі 3 әрекетің бітті. Ертең жаңа маршрут болады.'; return; }
    seenHow.student ? start(true) : openHow(() => start(true), 'student');
  } catch { if ($('menu').hidden) menu(); $('err').textContent = 'Күннің қашуы ашылмады. Интернетті тексеріп, қайта көр.'; $('err').hidden = false; } finally { $('daily').disabled = false; }
}
$('daily').onclick = () => { if (enter()) daily(); };
document.querySelectorAll('[data-course]').forEach(b => b.onclick = () => setCourse(+b.dataset.course));
function setCourse(c) { course = c; store.set('course', c); document.querySelectorAll('[data-course]').forEach(b => b.setAttribute('aria-checked', +b.dataset.course === c)); } setCourse(course);

/* суретті түсіндірме: суреттер ойынның өз модельдерінен түсіріледі */
const seenHow = {}; let howNext = null, shots;
function shoot(fill, cx = 0, cy = 1.05, d = 4.2, h = 1.5) {
  const sc = new THREE.Scene(), g = new THREE.Group(); sc.background = new THREE.Color(0xe9efe9); sc.add(new THREE.HemisphereLight(0xffffff, 0xa89a78, 2.4), g); const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(2, 4, 4); sc.add(l); const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshLambertMaterial({ color: 0xc9d3cc })); fl.rotation.x = -Math.PI / 2; sc.add(fl); fill(g);
  const cm = new THREE.PerspectiveCamera(32, 1.25, .1, 50); cm.position.set(cx + .9, cy + h, d); cm.lookAt(cx, cy, 0); const pr = ren.getPixelRatio(); ren.setPixelRatio(1); ren.setSize(300, 240, false); ren.render(sc, cm); const c = document.createElement('canvas'); c.width = 300; c.height = 240; c.getContext('2d').drawImage(ren.domElement, 0, 0); ren.setPixelRatio(pr); return c;
}
function makeShots() {
  const P = (g, o, x = 0, a = .25) => { const p = person(o); scene.remove(p.g); p.g.position.x = x; p.g.rotation.y = a; g.add(p.g); return p; }, B0 = (g, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); g.add(m); }, H = { coat: 0xffffff, legs: 0x1f2a44, sleeve: 0xffffff, tie: 0x17756f, hair: 0x1d1917, pack: 0xffc23d }, u = (i, l) => ({ ...UNI[i], hair: HAIR[0], long: l });
  const cone = (g, x, a, c) => { const s = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20, 0, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, side: 2 })); s.rotation.set(-Math.PI / 2, 0, a); s.position.set(x, .03, 0); g.add(s); };
  shots = {
    teacher: [
      ['ok', 'Формада, қолы бос: тиме', shoot(g => { P(g, u(0, true), -.55); P(g, u(1), .55, -.1); })],
      ['no', 'Тоқтат: формасыз жүр', shoot(g => { P(g, look3({ ...u(0) }, 'hood')); })],
      ['no', 'Тоқтат: тамақ жеп жүр', shoot(g => { P(g, { ...u(1), item: 'food' }, 0, .5); })],
      ['no', 'Тоқтат: телефонмен жүр', shoot(g => { P(g, { ...u(0, true), item: 'phone' }, 0, .5); })],
    ],
    student: [
      ['no', 'Мұғалімнің сары жарығына түспе', shoot(g => { cone(g, -1, -.75, 0xffc23d); P(g, STAFF.zavuch, -1, 1.2); P(g, H, 1.1, -.6); }, 0, .8, 6)],
      ['ok', 'Бұта мен үлкен гүлге жасырын', shoot(g => { P(g, H, .1, .2).g.position.z = -.4; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.85, 2), new THREE.MeshLambertMaterial({ color: 0x3f7f45 })); m.position.set(0, .55, .5); g.add(m); })],
      ['no', 'Есік жыпылықтаса, ішінен мұғалім шығады', shoot(g => { B0(g, 5, 2.6, .2, 0, 1.3, -.9, 0xf6efe0); B0(g, 1.4, 2.1, .14, -.5, 1.05, -.78, 0xff4a30); P(g, STAFF.duty, .6, .3); }, 0, 1.05, 5)],
      ['ok', 'КПП: күзетші бұрылғанда бетіңді сканерлет', shoot(g => { B0(g, 1.8, 1.7, 1.2, 1.3, .85, -.4, 0xead9bb); B0(g, 2, .16, 1.5, 1.3, 1.78, -.4, 0x17756f); B0(g, 1.8, .03, 1.2, -.8, .02, .2, 0xffd97a); for (let i = 0; i < 4; i++) B0(g, .4, .1, .1, -1.4 + i * .4, .85, -.5, i % 2 ? 0xffffff : 0xc5362b); const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0x35c759 })); m.position.set(.6, 2.05, .2); g.add(m); P(g, H, -.8, .3); }, 0, .95, 5.4)],
    ],
  }; size();
}
function openHow(next, r = role) {
  if (!shots) makeShots(); howNext = next; seenHow[r] = true; const st = r === 'student'; $('hT').textContent = st ? 'Қалай қашасың?' : 'Кімді тоқтатасың?';
  $('hCards').replaceChildren(...shots[r].map(([k, t, c]) => { const f = document.createElement('figure'), q = document.createElement('figcaption'), b = document.createElement('b'); f.className = k; b.textContent = k === 'ok' ? '✓' : '✕'; q.textContent = t; f.append(c, b, q); return f; }));
  $('hNote').textContent = st ? 'Апта 5 күн, әр күні басқа жерден шығасың. Сыртқа екі есік бар, аумақтан тек КПП арқылы шығасың. 2 және 3-курста дәлізде камера бар: көк жарығына түспе. Ешкімге көрінбесең, «Елес» бонусын аласың.' : 'Дұрыс тоқтатсаң, ұпай өседі. Жазықсыз студентті тоқтатсаң, ұпай кемиді. Екі қабатты да тексер.'; $('hGo').textContent = next ? 'Түсіндім, бастау' : 'Түсіндім'; show('how');
}
$('hGo').onclick = () => { if (howNext) howNext(); else show('menu'); }; $('openHow').onclick = () => openHow(null);
$('again').onclick = () => S.daily ? daily() : start(); const menu = () => { if (S.mode !== 'over' && S.mode !== 'menu') { log('end'); if (S.daily) { endDaily(); flush().catch(() => { }); } } clearAll(); $('dayCard').hidden = $('stick2').hidden = $('kpp').hidden = true; hero.g.visible = boss.g.visible = false; ringM.visible = beam.visible = arrow.visible = false; S = { mode: 'menu', t: 0 }; $('hud').hidden = true; show('menu'); }; $('toMenu').onclick = $('quit').onclick = menu;
$('share').onclick = async () => { const d = { title: 'Байқатпа! JIHC ойыны', text: S.daily ? `Байқатпа! Күннің қашуы №${D.n}\n${S.score ? `${'⭐'.repeat(1 + S.stealth)} ${S.score} ұпай, ${D.used}-әрекет` : `Ұсталдым. ${S.far}`}\nСен өте аласың ба?` : `JIHC-те ${S.score} ұпай жинадым. Сен ше?`, url: location.href.split('?')[0] }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.text + ' ' + d.url); $('share').textContent = 'Сілтеме көшірілді'; } } catch { } };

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
function sfx(n) { if (muted || !ac) return; const p = { alert: [[620, 0, .1, 'square'], [880, .1, .18, 'square']], caught: [[330, 0, .16, 'sawtooth'], [240, .15, .16, 'sawtooth'], [160, .3, .35, 'sawtooth']], pick: [[660, 0, .07, 'triangle'], [990, .07, .12, 'triangle']], win: [[523, 0, .12, 'triangle'], [659, .12, .12, 'triangle'], [784, .24, .12, 'triangle'], [1047, .36, .3, 'triangle']], tick: [[1200, 0, .04, 'sine']], door: [[210, 0, .1, 'sawtooth'], [140, .08, .16, 'sawtooth']], creak: [[300, 0, .12, 'sawtooth'], [380, .14, .16, 'sawtooth']], beep: [[1400, 0, .08, 'sine'], [1800, .1, .12, 'sine']], cam: [[900, 0, .08, 'square'], [900, .14, .08, 'square'], [900, .28, .08, 'square']], bush: [[180, 0, .06, 'triangle'], [150, .06, .08, 'triangle']] }[n]; for (const [f, t, d, w] of p) { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = w; o.frequency.value = f; g.gain.setValueAtTime(w === 'triangle' || w === 'sine' ? .16 : .06, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); } }
const mute = () => { $('snd').textContent = muted ? '♪̸' : '♪'; $('snd').style.opacity = muted ? .55 : 1; $('snd').setAttribute('aria-pressed', !muted); }; mute(); $('snd').onclick = () => { muted = !muted; store.set('mute', muted); mute(); };

addEventListener('resize', size); size(); beam.visible = arrow.visible = false; path({ x: 0, z: 0 }, GOAL); hero.g.visible = false;
// өткен аптаның жеңімпазы (болмаса осы аптаның көшбасшысы) холл мен мәзірдегі таблода тұрады
let champ = null;
(async () => { let q = await rpc('group_league', { p_ago: 1 }), l = true; if (!q.length) { q = await rpc('group_league', { p_ago: 0 }); l = false; } if (!q.length) return; champ = { grp: q[0].grp, last: l }; const t = `${l ? 'Апта жеңімпазы' : 'Апта көшбасшысы'}: ${gName(q[0].grp)}`; TICKER.unshift(t); await document.fonts?.ready; led1.set(TICKER.join('   •   ')); hallSign(t); })().catch(() => { });
function hallSign(t) { const l = label(t, { w: 6, bg: '#ffc21a', color: '#1c1c1c', size: 90 }); l.rotation.x = -.75; l.position.set(12, 2.4, 9.2); scene.add(l); }
log('open'); if (store.get('pend', []).length) flush().catch(() => { });
document.fonts?.ready.then(() => led1.set(TICKER.join('   •   ')));
if (location.hostname === 'localhost') window.T = { get S() { return S; }, get D() { return D; }, get guards() { return guards; }, get kids() { return kids; }, get items() { return items; }, get target() { return target; }, get eyes() { return eyes; }, cams, bushes, walls, step, path, inp, blocked, PATROL, NODES, SPOTS, SPOTS2, starts, stairs, doors, KPP, GOAL, F2, dist, day, daily, hallSign, floorOf, escaped, ray, halt() { stop = true; }, draw(n = 1) { for (let i = 0; i < n; i++) camera(.05, last += 50); ren.render(scene, cam); leds(last += 40); minimap(); }, hud };
requestAnimationFrame(frame);
