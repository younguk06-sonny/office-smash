// 물건 모델: 전부 직접 만든 도형 조합. 바닥이 y=0
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = new T.Color();
export const DET = { lo: false };
export class B {
  constructor() { this.p = []; this.n = []; this.c = []; this.w = []; }
  add(g, col, o = {}) {
    g = g.index ? g.toNonIndexed() : g;
    const m = new T.Matrix4().compose(
      new T.Vector3(o.x || 0, o.y || 0, o.z || 0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
      new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
    g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    C.set(col);
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) { this.c.push(C.r, C.g, C.b); this.w.push(o.w || 0); }
    return this;
  }
  // 상자: 가운데 x,z / 바닥 y
  box(w, h, d, x, y, z, col, o = {}) { return this.add(new T.BoxGeometry(w, h, d), col, { ...o, x, y: y + h / 2, z }); }
  rbox(w, h, d, x, y, z, col, r, o = {}) { if (DET.lo) return this.box(w, h, d, x, y, z, col, o); return this.add(new RoundedBoxGeometry(w, h, d, o.seg ? 2 : 1, Math.min(r || Math.min(w, h, d) * .18, Math.min(w, h, d) * .49)), col, { ...o, x, y: y + h / 2, z }); }
  cyl(rt, rb, h, x, y, z, col, s = 12, o = {}) { if (DET.lo) s = Math.max(3, Math.min(s, 6)); return this.add(new T.CylinderGeometry(rt, rb, h, s), col, { ...o, x, y: y + h / 2, z }); }
  // 누운 원기둥 (축 방향 지정)
  rod(r, len, x, y, z, col, ax = 'x', s = 10, o = {}) { if (DET.lo) s = Math.max(3, Math.min(s, 6)); return this.add(new T.CylinderGeometry(r, o.r2 ?? r, len, s), col, { ...o, x, y, z, rz: ax === 'x' ? Math.PI / 2 : 0, rx: ax === 'z' ? Math.PI / 2 : 0 }); }
  sph(r, x, y, z, col, o = {}) { return this.add(DET.lo ? new T.SphereGeometry(r, 7, 5) : new T.SphereGeometry(r, o.a || 12, o.b || 8), col, { ...o, x, y, z }); }
  tor(r, t, x, y, z, col, o = {}) { return this.add(DET.lo ? new T.TorusGeometry(r, t, 3, 9, o.arc || Math.PI * 2) : new T.TorusGeometry(r, t, o.a || 7, o.b || 18, o.arc || Math.PI * 2), col, { ...o, x, y, z }); }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aW', new T.Float32BufferAttribute(this.w, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}
const mk = f => () => { const b = new B(); f(b); return b.done(); };
const PI = Math.PI;

// ───── 친구들 ─────
export const KIDS = [
  { id: 'rian', n: '손리안', suit: '#ff5c9d', hair: '#2a170e', style: 'long', acc: '#ffffff', pin: '#ff8fc0' },
  { id: 'yeseo', n: '변예서', suit: '#ffbf1f', hair: '#3b2114', style: 'ponytail', acc: '#ff4d6d' },
  { id: 'sea', n: '이세아', suit: '#38a8ff', hair: '#16131c', style: 'xlong', acc: '#ffd23f' },
  { id: 'ayun', n: '류아윤', suit: '#9b6bff', hair: '#4a2817', style: 'bob', acc: '#7ef0c8', glasses: 1 },
  { id: 'eunkyung', n: '김은경', suit: '#ff7a2e', hair: '#24150c', style: 'twintail', acc: '#ff5fa2' },
  { id: 'doyun', n: '장도윤', suit: '#ff4646', hair: '#151010', style: 'boy', acc: '#ffffff', skin: '#d9a477' },
  { id: 'seunghyun', n: '김승현', suit: '#2fbf71', hair: '#2a1a12', style: 'boy', acc: '#ffffff', skin: '#f3cdaa', wide: 1.12 },
  { id: 'hayun', n: '이하윤', suit: '#3c55b5', hair: '#1a1410', style: 'neat', acc: '#ffffff' },
];
const tagC = (g, map) => { const c = g.attributes.color.array, w = g.attributes.aW.array; for (const [h, v] of map) { C.set(h); for (let i = 0; i < w.length; i++) if (!w[i] && Math.abs(c[i * 3] - C.r) + Math.abs(c[i * 3 + 1] - C.g) + Math.abs(c[i * 3 + 2] - C.b) < .004) w[i] = v; } return g; };
export function kidGeo(k, { legs = true, wave = true } = {}) {
  const b = new B(), sk = k.skin || '#f8d3b4', W = k.wide || 1, H = k.hair;
  if (legs) for (const s of [-1, 1]) { b.cyl(.065, .06, .26, s * .085, .09, 0, '#4b5a86', 10); b.rbox(.12, .11, .2, s * .085, 0, .025, '#f3ece2', .045); }
  // 패딩
  b.sph(.2, 0, .53, 0, k.suit, { sx: W, sy: 1.12, sz: .84, a: 18, b: 14 });
  b.tor(.188 * W, .018, 0, .47, 0, k.acc, { rx: PI / 2, sy: .84 });
  b.tor(.196 * W, .012, 0, .59, 0, k.suit, { rx: PI / 2, sy: .84 });
  // 팔
  b.add(new T.CapsuleGeometry(.058, .2, DET.lo ? 1 : 3, DET.lo ? 5 : 9), k.suit, { x: -.215 * W, y: .54, z: .03, rz: -.45 });
  b.sph(.058, -.285 * W, .41, .05, k.acc);
  if (wave) { b.add(new T.CapsuleGeometry(.058, .2, DET.lo ? 1 : 3, DET.lo ? 5 : 9), k.suit, { x: .24 * W, y: .7, z: .03, rz: -.75 + PI }); b.sph(.06, .33 * W, .82, .04, k.acc); }
  else { b.add(new T.CapsuleGeometry(.058, .2, DET.lo ? 1 : 3, DET.lo ? 5 : 9), k.suit, { x: .215 * W, y: .54, z: .03, rz: .45 }); b.sph(.058, .285 * W, .41, .05, k.acc); }
  // 목도리
  b.tor(.112, .042, 0, .735, 0, k.acc, { rx: PI / 2 }); b.rbox(.07, .2, .035, .07, .54, .168, k.acc, .015, { rx: -.1 });
  // 머리
  const hy = .97; b.sph(.215, 0, hy, 0, sk, { sy: .95, a: 22, b: 16 });
  for (const s of [-1, 1]) {
    b.sph(.033, s * .08, hy - .005, .194, '#201612', { sy: 1.25, sz: .5 }); b.sph(.011, s * .08 + .011, hy + .016, .211, '#ffffff', { a: 8, b: 6 });
    b.sph(.036, s * .128, hy - .068, .165, '#ff9f9f', { sy: .62, sz: .5 }); b.sph(.035, s * .212, hy - .01, 0, sk);
    b.rbox(.06, .012, .012, s * .08, hy + .062, .196, H, .005, { rz: s * -.12 });
  }
  b.tor(.034, .0085, 0, hy - .07, .198, '#b4483f', { rz: PI, arc: PI, a: 6, b: 10 });
  if (k.glasses) { for (const s of [-1, 1]) b.tor(.062, .0085, s * .08, hy - .002, .212, '#6a3fd0', { a: 6, b: 20 }); b.rbox(.03, .01, .01, 0, hy + .005, .214, '#6a3fd0', .004); }
  // 머리카락
  b.add(new T.SphereGeometry(.232, DET.lo ? 8 : 20, DET.lo ? 4 : 10, 0, PI * 2, 0, PI * .5), H, { y: hy + .015, z: -.014, rx: -.16 });
  b.sph(.222, 0, hy + .01, -.03, H, { sy: .93, sz: .97, a: 18 });
  for (let i = -2; i <= 2; i++) b.sph(.052, i * .068, hy + .137 - Math.abs(i) * .014, .156 - Math.abs(i) * .019, H, { sy: .8, sz: .7, a: 10, b: 8 });
  const st = k.style;
  if (st === 'long' || st === 'xlong') {
    const L = st === 'xlong' ? .46 : .36; b.rbox(.36, L, .13, 0, hy - L + .08, -.135, H, .06);
    for (const s of [-1, 1]) b.add(new T.CapsuleGeometry(.05, L - .14, 4, 8), H, { x: s * .2, y: hy - L / 2 + .06, z: -.01 });
  }
  if (st === 'bob') { b.rbox(.43, .25, .22, 0, hy - .17, -.085, H, .09); for (const s of [-1, 1]) b.sph(.075, s * .19, hy - .1, .03, H, { sy: 1.4 }); }
  if (st === 'ponytail') { b.sph(.05, 0, hy + .12, -.23, k.acc); b.sph(.095, 0, hy - .02, -.3, H, { sy: 1.9, sz: .8, rx: .25 }); }
  if (st === 'twintail') for (const s of [-1, 1]) { b.sph(.04, s * .225, hy + .05, -.03, k.acc); b.sph(.078, s * .29, hy - .09, -.03, H, { sy: 1.9, rz: s * .25 }); }
  if (st === 'boy') for (let i = 0; i < 6; i++) b.add(new T.ConeGeometry(.05, .1, 6), H, { x: (i - 2.5) * .062, y: hy + .225 - Math.abs(i - 2.5) * .02, z: -.02 + (i % 2) * .05, rz: -(i - 2.5) * .22 });
  if (k.pin) { b.sph(.03, .15, hy + .13, .13, k.pin); b.sph(.03, .185, hy + .1, .11, k.pin); b.sph(.018, .168, hy + .115, .135, '#fff6a0'); }
  const G0 = tagC(b.done(), [[k.acc, 13], [k.suit, 13], [H, 14]]); G0.setAttribute('aT', new T.BufferAttribute(new Float32Array(G0.attributes.aW.count).fill(2), 1)); return G0;
}
export const TEACHER = { id: 'teacher', n: '선생님', suit: '#5f8f6e', hair: '#3a2a22', style: 'bob', acc: '#ffd23f' };
const adult = (suit, hair, acc, st = 'neat') => () => { if (DET.lo) { const g = crowd(suit, hair, acc, st).done(); g.scale(1.3, 1.42, 1.3); g.computeBoundingBox(); g.computeBoundingSphere(); return g; } const g = kidGeo({ suit, hair, acc, style: st }, { wave: false }); g.scale(1.3, 1.42, 1.3); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };

// ───── 동물 ─────
const dog = (col, dark, curl) => mk(b => {
  b.sph(.17, 0, .27, 0, col, { sz: 1.45, sy: .95 }); b.sph(.13, 0, .45, .22, col); b.sph(.07, 0, .41, .33, col, { sy: .8 }); b.sph(.025, 0, .435, .4, '#201612');
  for (const s of [-1, 1]) { b.sph(.019, s * .055, .475, .33, '#201612'); b.sph(.06, s * .125, .44, .2, dark, { sy: 1.5, sx: .6 }); for (const z of [-.15, .15]) { b.cyl(.04, .035, .2, s * .09, 0, z, col, 8); if (curl) b.sph(.055, s * .09, .055, z, col, { a: 8, b: 6 }); } }
  b.sph(.055, 0, .44, -.26, dark); if (curl) { b.sph(.1, 0, .57, .2, col); for (let i = 0; i < 7; i++) b.sph(.07, Math.sin(i * 2.4) * .13, .33 + .05 * Math.cos(i), (i - 3) * .07, col, { a: 8, b: 6 }); }
});
const cat = mk(b => {
  const c = '#f2a65a'; b.sph(.11, 0, .18, -.02, c, { sz: 1.5 }); b.sph(.09, 0, .31, .16, c); for (const s of [-1, 1]) { b.add(new T.ConeGeometry(.035, .07, 4), c, { x: s * .05, y: .405, z: .15 }); b.sph(.014, s * .035, .325, .24, '#201612'); for (const z of [-.1, .1]) b.cyl(.025, .022, .13, s * .06, 0, z, '#fff3e0', 6); }
  b.sph(.012, 0, .3, .25, '#ff7d8a'); b.add(new T.CapsuleGeometry(.02, .2, 3, 6), c, { y: .3, z: -.2, rx: .5 });
});
const bunny = mk(b => { // 통통이
  const c = '#b8aea4', d = '#d9cfc5'; b.sph(.11, 0, .11, 0, c, { sy: 1.1 }); b.sph(.07, 0, .1, .05, d); b.sph(.095, 0, .27, .01, c); for (const s of [-1, 1]) { b.add(new T.CapsuleGeometry(.026, .12, 4, 8), c, { x: s * .045, y: .42, rz: -s * .18 }); b.add(new T.CapsuleGeometry(.013, .09, 4, 6), '#f3c6c6', { x: s * .046, y: .42, z: .018, rz: -s * .18 }); b.sph(.013, s * .036, .285, .1, '#201612'); b.sph(.045, s * .07, .03, .07, c); b.sph(.035, s * .115, .15, .03, c); b.sph(.02, s * .06, .25, .09, '#f5b5b5', { sz: .4 }); } b.sph(.011, 0, .262, .106, '#e58a8a');
});
const pigeon = mk(b => { b.sph(.07, 0, .12, 0, '#8d97a8', { sz: 1.5 }); b.sph(.042, 0, .2, .08, '#5f7f86'); b.add(new T.ConeGeometry(.012, .04, 6), '#e8b04a', { y: .195, z: .135, rx: PI / 2 }); b.box(.07, .015, .1, 0, .12, -.13, '#6d7686'); for (const s of [-1, 1]) { b.sph(.05, s * .05, .125, -.01, '#a9b2c1', { sx: .4, sz: 1.5 }); b.cyl(.006, .006, .06, s * .025, 0, 0, '#e07a5f', 5); } });

// ───── 차 ─────
const wheels = (b, L, W, r, col = '#1c1e24') => { for (const z of [-.31, .31]) for (const s of [-1, 1]) { b.rod(r, .22, s * (W / 2 - .1), r, z * L, col, 'x', 20); b.rod(r * .66, .235, s * (W / 2 - .1), r, z * L, '#aab2be', 'x', 16, { w: 11 }); for (let i = 0; i < 5; i++) b.box(.01, r * .5, r * .12, s * (W / 2 + .02), r - r * .25, z * L, '#3a3f4a', { rx: i * PI / 5 * 2 }); } };
// 옆모습을 그려서 부드럽게 깎은 차체
const prof = (b, draw, W, col, w, bev = .07) => { const sh = new T.Shape(); draw(sh); const g = new T.ExtrudeGeometry(sh, { depth: W - bev * 2, bevelEnabled: !DET.lo, bevelThickness: bev, bevelSize: bev * .8, bevelOffset: -bev * .8, bevelSegments: 3, curveSegments: DET.lo ? 3 : 8 }); g.translate(0, 0, -(W - bev * 2) / 2); g.rotateY(-PI / 2); g.deleteAttribute('uv'); b.add(g, col, { w }); };
const car = (col, top) => mk(b => {
  prof(b, s => { s.moveTo(-2.12, .36); s.quadraticCurveTo(-2.2, .7, -2.1, .88); s.quadraticCurveTo(-1.9, .97, -1.5, .97); s.lineTo(.95, .93); s.quadraticCurveTo(1.85, .87, 2.08, .68); s.quadraticCurveTo(2.2, .5, 2.12, .34); s.lineTo(1.75, .27); s.absarc(1.333, .33, .41, -.1, PI + .1, false); s.lineTo(-.92, .24); s.absarc(-1.333, .33, .41, -.1, PI + .1, false); s.closePath(); }, 1.8, col, 9);
  prof(b, s => { s.moveTo(-1.82, .92); s.quadraticCurveTo(-1.5, 1.38, -1.05, 1.43); s.lineTo(.12, 1.45); s.quadraticCurveTo(.5, 1.38, 1.08, .9); s.closePath(); }, 1.5, '#131a26', 10, .12);
  prof(b, s => { s.moveTo(-1.3, 1.36); s.quadraticCurveTo(-1.1, 1.47, -.6, 1.49); s.lineTo(.05, 1.49); s.quadraticCurveTo(.3, 1.46, .42, 1.37); s.closePath(); }, 1.38, col, 9, .05);
  for (const s of [-1, 1]) { b.box(.03, .5, .07, s * .735, .92, -.42, col, { w: 9 }); b.box(.03, .5, .06, s * .735, .9, -1.28, col, { w: 9, rx: -.5 }); b.rbox(.42, .13, .1, s * .6, .6, 2.07, '#fff3d2', .05, { w: 2, ry: s * .25 }); b.rbox(.46, .1, .08, s * .6, .72, -2.1, '#f0303a', .03, { w: 3 }); b.rbox(.17, .13, .2, s * .98, .93, .72, col, .05, { w: 9 }); b.box(.015, .02, .16, s * .905, .74, .1, '#c6ccd6', { w: 11 }); b.box(.012, .5, .012, s * .902, .4, -.4, '#15171c'); b.box(.012, .5, .012, s * .902, .4, .62, '#15171c'); }
  b.rbox(1.1, .16, .06, 0, .4, 2.12, '#15171c', .03); b.box(.9, .02, .02, 0, .48, 2.16, '#c6ccd6', { w: 11 }); b.box(.5, .12, .02, 0, .48, -2.17, '#f4f4f4'); b.box(1.5, .1, 3.3, 0, .2, 0, '#15171c'); wheels(b, 4.3, 1.8, .34); if (top) b.rbox(.5, .17, .24, 0, 1.5, -.3, top, .06, { w: 2 });
});
const bus = (col, str) => mk(b => {
  b.rbox(2.5, 2.55, 10.4, 0, .42, 0, col, .22, { w: 9 }); b.rbox(2.54, .85, 9.6, 0, 1.55, .05, '#26374a', .1, { w: 10 }); b.rbox(2.3, 1.3, .1, 0, 1.25, 5.18, '#26374a', .05, { w: 10 }); b.rbox(2.55, .22, 10.3, 0, .85, 0, str, .05);
  for (let i = 0; i < 6; i++) b.box(2.56, .87, .12, 0, 1.54, -4.2 + i * 1.6, col);
  for (const s of [-1, 1]) { b.rbox(.4, .22, .1, s * .85, .8, 5.18, '#fff6d8', .05, { w: 2 }); b.rbox(.25, .4, .1, s * 1.0, .9, -5.18, '#e0343c', .05, { w: 3 }); }
  b.rbox(1.6, .3, .1, 0, 2.62, 5.16, '#ffcf5a', .04, { w: 2 }); b.rbox(2.2, .1, 9.8, 0, 2.95, 0, '#ffffff', .05); wheels(b, 10.4, 2.5, .46);
});
const truck = mk(b => { b.rbox(1.9, 1.5, 1.5, 0, .5, 1.9, '#3f7fd6', .2, { w: 9 }); b.rbox(1.7, .6, .1, 0, 1.25, 2.64, '#26374a', .05, { w: 10 }); b.box(1.95, .2, 3.4, 0, .55, -.6, '#5a6475'); for (let i = 0; i < 6; i++) b.rbox(.9, .7, .95, (i % 2 - .5) * .94, .75, -1.7 + (i >> 1) * 1.02, ['#c99a62', '#d8ac74', '#b98850'][i >> 1], .04); for (const s of [-1, 1]) b.rbox(.3, .18, .08, s * .68, .72, 2.64, '#fff6d8', .04, { w: 2 }); wheels(b, 4.6, 1.9, .36); });
const foodtruck = mk(b => { // 붕어빵 트럭
  b.rbox(1.9, 1.5, 1.3, 0, .45, 2.0, '#ffb03a', .2, { w: 9 }); b.rbox(1.65, .55, .1, 0, 1.2, 2.63, '#26374a', .05, { w: 10 }); b.rbox(2.1, 1.75, 3.5, 0, .45, -.55, '#fff0d2', .1); b.box(.06, .8, 2.3, 1.05, 1.15, -.5, '#5a3a22'); for (let i = 0; i < 6; i++) b.box(.9, .05, .42, 1.42, 2.02, -1.6 + i * .42, i % 2 ? '#fff' : '#e8452c', { rz: -.3 });
  b.sph(.38, 0, 2.62, -.5, '#d98d3e', { sz: 1.7, sx: .55 }); b.add(new T.ConeGeometry(.3, .4, 4), '#d98d3e', { y: 2.62, z: -1.25, sx: .5, rx: PI / 2 }); b.sph(.05, .17, 2.72, -.05, '#402412'); wheels(b, 4.6, 1.9, .34);
});
const train = mk(b => { b.rbox(3, 3.1, 19.2, 0, .75, 0, '#dfe4ea', .3, { w: 9 }); b.rbox(3.04, .5, 19, 0, 1.25, 0, '#2c62c8', .08); b.rbox(3.05, .9, 18, 0, 2.1, 0, '#22303f', .08, { w: 10 }); for (let i = 0; i < 9; i++) b.box(3.07, .95, .9, 0, 2.08, -8.4 + i * 2.1, i % 2 ? '#dfe4ea' : '#c9d0d9'); b.rbox(2.5, .35, 15, 0, 3.85, 0, '#9aa3af', .1); for (const z of [-6.5, 6.5]) b.box(2.4, .7, 3, 0, .1, z, '#30343c'); });

// ───── 나무 ─────
const tier = (R, H, n, drop, seed) => { const P = []; const q = i => { const a = i / n * PI * 2, k = (i % 2 ? .66 : 1) * (1 + .16 * Math.sin(i * 7.3 + seed)); return [Math.cos(a) * R * k, -drop * (i % 2 ? .35 : 1) - .1 * Math.sin(i * 3.1 + seed), Math.sin(a) * R * k]; }; for (let i = 0; i < n; i++) { const A = q(i), B2 = q((i + 1) % n), A1 = [A[0] * .5, H * .42, A[2] * .5], B1 = [B2[0] * .5, H * .42, B2[2] * .5]; P.push(0, H, 0, ...B1, ...A1, ...A1, ...B1, ...A, ...B1, ...B2, ...A, ...A, ...B2, 0, H * .12, 0); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const x = P[i * 3], z = P[i * 3 + 2], l = Math.hypot(x, z) || 1, up = N.getY(i) > 0 ? .62 : -.5; const nx = N.getX(i) * .45 + x / l * .5, nz = N.getZ(i) * .45 + z / l * .5, L = Math.hypot(nx, up, nz); N.setXYZ(i, nx / L, up / L, nz / L); } return g; };
const pine = (c1 = '#4f7a58', c2 = '#5b8a60', sl = 1) => mk(b => { b.cyl(.07, .2, 5, 0, 0, 0, '#ffffff', 9, { w: 7 }); const n = DET.lo ? 4 : 8; for (let i = 0; i < n; i++) { const f = i / (n - 1), R = (1.85 * (1 - f) + .3) * sl; b.add(tier(R, DET.lo ? 1.9 - f * .5 : 1.15 - f * .25, DET.lo ? 10 : 22, .32 * (1 - f) + .08, i * 2.1), i % 2 ? c2 : c1, { y: 1.15 + f * 4.3, ry: i * 1.3, w: 8 }); } });
const bare = mk(b => { b.cyl(.1, .2, 2.1, 0, 0, 0, '#ffffff', 9, { w: 7 }); let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const up = new T.Vector3(0, 1, 0), br = (p, d, L, r, k) => { const e = p.clone().addScaledVector(d, L), m = p.clone().lerp(e, .5), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up, d), 'YXZ'); b.add(new T.CylinderGeometry(r * .62, r, L, DET.lo ? 3 : 6, 1, true), '#ffffff', { x: m.x, y: m.y, z: m.z, rx: q.x, ry: q.y, rz: q.z, w: 7 }); if (k < (DET.lo ? 2 : 3)) { const n = k ? 3 : 4; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rn() * 1.6, t = .5 + rn() * .35; br(e, d.clone().multiplyScalar(1 - t * .55).add(new T.Vector3(Math.cos(a) * t * .9, .62, Math.sin(a) * t * .9)).normalize(), L * (.62 + rn() * .2), r * .6, k + 1); } } if (k >= 1) b.add(new T.IcosahedronGeometry((.46 - k * .06) * (.8 + rn() * .5), DET.lo ? 0 : 1), '#f3f7ff', { x: e.x, y: e.y + .05, z: e.z, sy: .78 }); }; br(new T.Vector3(0, 1.9, 0), new T.Vector3(.06, 1, .03).normalize(), .9, .1, 0); });
const xmas = mk(b => { b.cyl(.2, .26, .8, 0, 0, 0, '#ffffff', 8, { w: 7 }); for (let i = 0; i < 5; i++) { const r = 2.1 - i * .4, y = .6 + i * 1.1; b.add(tier(r * 1.08, 1.6, DET.lo ? 10 : 26, .3, i), i % 2 ? '#4d9a62' : '#41875a', { y: y + .25, w: 8 }); for (let j = 0; j < 9 - i; j++) { const a = j / (9 - i) * PI * 2 + i; b.sph(.1, Math.cos(a) * r * .86, y + .17, Math.sin(a) * r * .86, ['#ff5a5a', '#ffd34d', '#5ad1ff', '#ff8fd0'][(i + j) % 4], { a: 8, b: 6, w: 2 }); } } b.add(new T.OctahedronGeometry(.34), '#ffe26b', { y: 6.7, w: 2 }); });

// ───── 건물 (크기 1로 만들고 늘려서 씀) ─────
const para = (b, c, h, t, y = .985) => { for (const s of [-1, 1]) { b.box(1.03, h, t, 0, y, s * (.515 - t / 2), c); b.box(t, h, 1.03, s * (.515 - t / 2), y, 0, c); } };
const apt = mk(b => { b.box(1, 1, 1, 0, 0, 0, '#ffffff', { w: 1 }); for (const x of [-.27, .27]) { b.box(.17, .075, .62, x, 1, 0, '#e8d3b4'); b.box(.19, .012, .68, x, 1.072, 0, '#f6f9ff'); b.box(.05, .035, .16, x + .03, 1.08, .1, '#8d93a8'); } b.box(.03, .05, .1, 0, 1, -.2, '#c9ced6'); para(b, '#f1e3cd', .022, .03); b.box(.9, .004, .92, 0, .998, 0, '#ffffff', { w: 21 }); });
// 높이에 따라 층수·돌출부·창틀·첨탑을 만드는 절차적 건물
// 창문 띠: w = 24 + 창문 칸 수 + 반폭(소수) → 셰이더가 칸마다 불을 켠다
const TRIM = '#f1ece4', DK = '#6f7486';
const proc = o => mk(b => {
  const { fl, cx, cz, tiers, spire, bay, balc, signs } = o, H = 1 / fl;
  const strip = (x0, y, hw, off, h, side, s, n) => { const g = new T.PlaneGeometry(hw * 2, h); b.add(g, '#ffffff', side === 'z' ? { x: x0, y: y + h / 2, z: s * off, ry: s > 0 ? 0 : PI, w: 24 + n + hw } : { x: s * off, y: y + h / 2, z: x0, ry: s * PI / 2, w: 24 + n + hw }); };
  let y0 = 0; tiers.forEach(([top, W, Dp], ti) => {
    const f0 = Math.round(y0 * fl), f1 = Math.round(top * fl), y1 = f1 / fl, hx = W / 2, hz = Dp / 2, nx = Math.max(2, Math.round(cx * W)), nz = Math.max(2, Math.round(cz * Dp));
    b.box(W, y1 - y0, Dp, 0, y0, 0, '#ffffff');
    for (let f = f0; f < f1; f++) { const y = f / fl; for (const s of [-1, 1]) { strip(0, y + H * .16, hx, hz + .003, H * .72, 'z', s, nx); strip(0, y + H * .16, hz, hx + .003, H * .72, 'x', s, nz); } if (!DET.lo) b.box(W + .035, H * .1, Dp + .05, 0, y, 0, TRIM); }
    if (!DET.lo) { // 세로 창틀
      for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) b.box(i % nx ? .07 / nx : .03, y1 - y0, .03, (i / nx - .5) * W, y0, s * (hz + .008), i % nx ? TRIM : '#ffffff');
      for (let i = 0; i <= nz; i++) for (const s of [-1, 1]) b.box(.024, y1 - y0, i % nz ? .07 / nz : .03, s * (hx + .006), y0, (i / nz - .5) * Dp, i % nz ? TRIM : '#ffffff');
    }
    // 튀어나온 처마와 난간
    b.box(W + .07, H * .24, Dp + .09, 0, y1 - H * .12, 0, TRIM); b.box(W * .95, H * .03, Dp * .95, 0, y1 + H * .1, 0, '#ffffff', { w: 21 });
    for (const s of [-1, 1]) { b.box(W + .05, H * .32, .025, 0, y1 + H * .1, s * (hz + .02), TRIM); b.box(.02, H * .32, Dp + .05, s * (hx + .015), y1 + H * .1, 0, TRIM); }
    // 가운데가 앞으로 나온 벽
    if (bay && ti === 0) for (const s of [-1, 1]) for (const x of bay) { const bw = W / nx * 1.02; b.box(bw, y1 - y0 - H * 1.3, .07, x, y0 + H * 1.1, s * (hz + .03), '#ffffff'); for (let f = f0 + 2; f < f1 - 0; f++) strip(x, f / fl + H * .2, bw / 2 * .86, hz + .068, H * .6, 'z', s, 2); }
    if (balc && !DET.lo) for (let f = f0 + 1; f < f1; f++) for (let i = 0; i < nx; i += 2) { const x = ((i + .5) / nx - .5) * W; b.box(W / nx * .9, H * .07, .07, x, f / fl + H * .02, hz + .04, '#dcd6cf'); b.box(W / nx * .9, H * .26, .008, x, f / fl + H * .07, hz + .073, '#b9c4d6'); }
    y0 = y1;
  });
  const [, tw, td] = tiers[tiers.length - 1];
  b.box(tiers[0][1] * .4, H * .14, .16, 0, H * .95, tiers[0][2] / 2 + .07, DK); // 현관 지붕
  b.box(tw * .3, H * .9, td * .36, -tw * .18, 1, -td * .1, '#d9d2c8'); b.box(tw * .33, H * .08, td * .4, -tw * .18, 1 + H * .9, -td * .1, '#ffffff', { w: 21 });
  if (!DET.lo) { b.cyl(.045, .045, H * .7, tw * .28, 1 + H * .1, td * .2, '#f2b632', 12); for (let i = 0; i < 3; i++) b.box(.05, H * .35, .07, tw * (.05 + i * .12), 1 + H * .1, -td * .3, '#a9b0be'); }
  if (spire) { b.box(tw * .5, H * 1.1, td * .5, 0, 1, 0, TRIM); b.box(tw * .34, H, td * .34, 0, 1 + H * 1.1, 0, '#ffffff'); b.add(new T.ConeGeometry(tw * .26, H * 2.6, 4, 1), '#4f6f8f', { y: 1 + H * 3.4, ry: PI / 4 }); b.cyl(.004, .01, H * 2.4, 0, 1 + H * 4.5, 0, '#dfe5ef', 6); b.add(new T.SphereGeometry(.016, 8, 6), '#ff4a3c', { y: 1 + H * 6.9, sy: .5, w: 2 }); for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(new T.ConeGeometry(.022, H * 1.2, 4), '#4f6f8f', { x: s * tw * .44, y: 1 + H * .8, z: q * td * .44, ry: PI / 4 }); }
  else if (fl > 18) { b.cyl(.004, .008, H * 2, tw * .1, 1 + H * .9, 0, '#dfe5ef', 6); b.add(new T.SphereGeometry(.012, 8, 6), '#ff4a3c', { x: tw * .1, y: 1 + H * 3, sy: .5, w: 2 }); }
  if (signs) for (const s of [-1, 1]) b.box(.022, .42, .13, s * .47, .44, .6, '#ffffff', { w: 19 });
});
const tower1 = proc({ fl: 7, cx: 5, cz: 4, tiers: [[1, .96, .94]], bay: [0], signs: 1 }), tower2 = proc({ fl: 10, cx: 5, cz: 4, tiers: [[.7, .98, .96], [1, .76, .74]], bay: [-.2, .2], signs: 1 }), tower3 = proc({ fl: 14, cx: 6, cz: 5, tiers: [[.43, 1, .98], [.79, .82, .8], [1, .58, .58]], bay: [0], spire: 1 });
const apt1 = proc({ fl: 15, cx: 9, cz: 3, tiers: [[1, .97, .94]], balc: 1 }), apt2 = proc({ fl: 21, cx: 9, cz: 3, tiers: [[.86, .98, .95], [1, .8, .8]], balc: 1 });
const villa = mk(b => {
  b.box(1, 1, 1, 0, 0, 0, '#ffffff', { w: 1 }); b.box(.96, .012, .96, 0, .985, 0, '#ffffff', { w: 21 }); para(b, '#a9776a', .1, .04, .985);
  b.box(.34, .22, .36, .24, .99, .2, '#b9a79c'); b.box(.38, .025, .4, .24, 1.21, .2, '#ffffff', { w: 21 }); b.box(.1, .16, .01, .24, 1, .385, '#6b4a3e');
  b.cyl(.1, .1, .15, -.26, .99, -.24, '#f2b632', 12); b.add(new T.SphereGeometry(.1, 12, 6, 0, PI * 2, 0, PI / 2), '#f2b632', { x: -.26, y: 1.14, z: -.24, sy: .45 });
  for (const y of [.37, .67]) for (const x of [-.25, .25]) { b.box(.3, .085, .09, x, y, .545, '#c9bdb4'); b.box(.31, .012, .1, x, y + .085, .545, '#f3f6fd'); if (!DET.lo) for (let i = 0; i < 5; i++) b.box(.008, .05, .008, x - .13 + i * .065, y + .09, .585, '#8f8a94'); }
  for (const [x, y, z] of [[.53, .42, .2], [.53, .72, -.2], [-.53, .55, .1], [-.53, .3, -.28]]) { b.box(.07, .07, .11, x, y, z, '#e3e6ec'); b.box(.075, .045, .07, x, y + .012, z, '#7d8494'); }
  b.box(.2, .21, .03, 0, 0, .505, '#3c2e30'); if (DET.lo) return; b.box(.05, .95, .03, -.47, 0, .515, '#7c6a64'); b.box(.3, .022, .16, 0, .23, .56, '#dfe5f2'); b.box(.02, .05, .02, .14, .2, .53, '#ffd98a', { w: 2 });
  b.box(.06, .2, .04, .36, .02, .52, '#8d93a2'); b.box(.15, .06, .05, .33, 0, .55, '#5f6675');
});
const shop = mk(b => {
  b.box(1, .76, 1, 0, .24, 0, '#ffffff', { w: 1 }); b.box(.985, .245, .985, 0, 0, 0, '#ffffff', { w: 20 }); for (const x of [-.49, .49]) for (const z of [-.49, .49]) b.box(.05, .25, .05, x, 0, z, '#8b8f9c');
  b.box(1.03, .105, 1.05, 0, .25, 0, '#ffffff', { w: 18 }); b.box(1.08, .018, 1.14, 0, .355, 0, '#dfe6f4'); b.box(.96, .012, .96, 0, .985, 0, '#ffffff', { w: 21 }); para(b, '#9aa0ad', .07, .035, .985);
  for (const s of [-1, 1]) { b.box(.022, .42, .13, s * .47, .44, .565, '#ffffff', { w: 19 }); b.box(.022, .42, .13, -s * .1, .44, -.565, '#ffffff', { w: 19 }); }
  b.box(.24, .12, .26, -.22, .99, .1, '#aab1bf'); b.box(.1, .08, .14, .2, .99, -.2, '#8d95a5'); b.box(.1, .08, .14, .33, .99, -.2, '#8d95a5'); b.cyl(.05, .05, .1, .3, .99, .25, '#3f8fd8', 10);
  for (const [x, z] of [[.3, .55], [-.3, .55]]) { b.box(.07, .06, .07, x, 0, z, '#c65a4a'); }
});

// ───── 명소 ─────
const station = mk(b => { b.box(70, 9, 24, 0, 5, 0, '#dfe8f2', { w: 1 }); b.box(74, 1.2, 27, 0, 14, 0, '#3d7bd9'); b.add(new T.CylinderGeometry(14, 14, 62, 24, 1, false, -PI / 2, PI), '#eef3f9', { y: 12, rz: PI / 2, sx: .75, ry: 0, rx: 0 }); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.cyl(.7, .7, 5.2, -31 + i * 8.8, 0, s * 9, '#b9c3cf', 10); b.rbox(26, 4, 1, 0, 9, 13.9, '#1f56b5', .4, { w: 2 }); });
const cityhall = mk(b => { b.box(34, 78, 22, 0, 0, 0, '#cfe0ef', { w: 1 }); b.box(36, 3, 24, 0, 78, 0, '#f3f7fc'); b.box(14, 8, 10, 0, 81, 0, '#b9cbdc'); b.cyl(.4, .6, 18, 0, 89, 0, '#e5e9ef', 8); b.box(90, 18, 26, 0, 0, 6, '#e6ebf1', { w: 1 }); b.box(92, 1.4, 28, 0, 18, 6, '#ffffff'); b.add(new T.CylinderGeometry(11, 11, 12, 28), '#9fc6e6', { x: -34, y: 24, z: 6, w: 1 }); b.rbox(20, 5, 1, 0, 66, 11.6, '#ff8a3c', .6, { w: 2 }); });
const dept = mk(b => { b.box(88, 44, 50, 0, 0, 0, '#efe3d6', { w: 1 }); b.box(91, 2.5, 53, 0, 44, 0, '#ffffff'); b.add(new T.CylinderGeometry(15, 15, 50, 28), '#d3e7f5', { x: 34, y: 25, z: 22, w: 1 }); b.rbox(40, 8, 1.4, -10, 33, 25.5, '#e2415f', 1, { w: 2 }); for (let i = 0; i < 6; i++) b.sph(2.1, -36 + i * 12, 30, 26, ['#ffd34d', '#ff8f8f', '#8fd6ff'][i % 3], { w: 2 }); });
const hospital = mk(b => { b.box(70, 46, 24, 0, 0, 0, '#f1f5f7', { w: 1 }); b.box(40, 30, 34, -10, 0, 22, '#dfeaf0', { w: 1 }); b.box(72, 1.6, 26, 0, 46, 0, '#fff'); b.box(3, 11, 1.2, 22, 30, 12.6, '#27ae7a', { w: 2 }); b.box(11, 3, 1.2, 22, 34, 12.6, '#27ae7a', { w: 2 }); b.cyl(8, 8, .6, 10, 47.6, 0, '#7f8c98', 24); });
const greenhouse = mk(b => { b.sph(22, 0, 0, 0, '#bfe9ef', { a: 24, b: 14, sy: .95, w: 5 }); b.sph(13, 24, 0, 6, '#c9eef0', { a: 20, b: 12, w: 5 }); b.cyl(23, 23.5, 3, 0, 0, 0, '#e9eef3', 28); for (let i = 0; i < 6; i++) b.tor(22.1, .28, 0, 0, 0, '#ffffff', { ry: i * PI / 6, arc: PI, a: 4, b: 24 }); });
const waterpark = mk(b => { b.rbox(60, 20, 34, 0, 0, 0, '#56b9e8', 5, { w: 1 }); b.sph(18, 0, 18, 0, '#eafaff', { sx: 1.45, sy: .5, w: 5 }); b.tor(12, 2.2, 32, 14, 0, '#ffcf3f', { ry: 1, b: 26 }); b.tor(9, 2.2, 36, 22, 6, '#ff6b8b', { ry: .4, b: 24 }); b.cyl(1.4, 1.4, 26, 40, 0, 2, '#e9eef3', 10); });
const pavilion = mk(b => { b.cyl(7, 7.4, 1, 0, 0, 0, '#cfd4da', 8); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.cyl(.35, .38, 5, Math.cos(a) * 5.6, 1, Math.sin(a) * 5.6, '#b8402f', 8); } b.add(new T.ConeGeometry(9, 3.6, 8), '#2f6e66', { y: 7.7 }); b.add(new T.ConeGeometry(8.2, 2.6, 8), '#f4f8ff', { y: 8.4 }); b.sph(.7, 0, 10, 0, '#ffd34d'); });
const mountain = mk(b => { const g = new T.ConeGeometry(1, 1, 64, 24, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), h = y + .5, r = Math.hypot(x, z); const k = 1 + .16 * Math.sin(a * 3 + 1) + .09 * Math.sin(a * 7 + h * 6) + .05 * Math.sin(a * 13 + h * 15); const hh = Math.pow(h, 1.25); p.setXYZ(i, x * k, hh * (1 + .1 * Math.sin(a * 5 + h * 9) * (1 - h)), z * k); } g.computeVertexNormals(); b.add(g, '#dfe9f2', { sx: 170, sy: 165, sz: 150 }); for (let i = 0; i < 260; i++) { const a = i * 2.399, f = .25 + .7 * ((i * .618) % 1), h = Math.pow(1 - f, 1.25), k = 1 + .16 * Math.sin(a * 3 + 1) + .09 * Math.sin(a * 7 + (1 - f) * 6); b.add(new T.ConeGeometry(6.5, 17, 6), i % 3 ? '#3d6e57' : '#4c7f66', { x: Math.cos(a) * 170 * f * k, z: Math.sin(a) * 150 * f * k, y: h * 165 + 5 }); } });
const moon = mk(b => { const g = new T.IcosahedronGeometry(1, 24), p = g.attributes.position, v = new T.Vector3(), cr = []; for (let i = 0; i < 26; i++) { const a = i * 2.399, y = 1 - (i + .5) / 13; cr.push([new T.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)), .12 + .2 * ((i * .37) % 1)]); } for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let h = 1; for (const [c, r] of cr) { const d = v.distanceTo(c) / r; if (d < 1.25) h += d < 1 ? -.035 * (1 - d * d) * r / .2 : .012 * (1.25 - d) * 4; } p.setXYZ(i, v.x * h, v.y * h, v.z * h); } g.computeVertexNormals(); b.add(g, '#fff0b8', { sx: 105, sy: 105, sz: 105, y: 105, w: 6 }); for (const [c, r] of cr) b.add(new T.CircleGeometry(r * 62, 16), '#e9d492', { x: c.x * 103.4, y: 105 + c.y * 103.4, z: c.z * 103.4, ry: Math.atan2(c.x, c.z), rx: -Math.asin(c.y), w: 6 }); });

// ───── 목록 ─────  [id, 이름, 만드는 함수, 옵션]
export const DEFS = [];
const D = (id, n, f, o = {}) => DEFS.push({ id, n, f, ...o });
// 교실 작은 것
D('gonggi', '공깃돌', mk(b => b.rbox(.02, .016, .02, 0, 0, 0, '#ffffff', .006)), { tint: ['#ff6b6b', '#ffd34d', '#5ec8ff', '#7ee08a', '#ff9be0'] });
D('marble', '구슬', mk(b => { b.sph(.013, 0, .013, 0, '#ffffff'); }), { tint: ['#4fc3ff', '#9be15d', '#ffb13d', '#ff7eb6'] });
D('crayon', '크레파스', mk(b => { b.rod(.006, .05, 0, .006, 0, '#ffffff', 'x', 8); b.rod(.0064, .026, 0, .0064, 0, '#fff7e6', 'x', 8); b.add(new T.ConeGeometry(.005, .012, 8), '#ffffff', { x: .03, y: .006, rz: -PI / 2 }); }), { tint: ['#ff4d4d', '#ffa62b', '#ffe14d', '#4cc46a', '#3b8bff', '#a05bff', '#ff78b8'], s: .024 });
D('clip', '꼬마 자석', mk(b => { b.tor(.014, .005, 0, .006, 0, '#e8343f', { rx: PI / 2, arc: PI }); b.box(.01, .01, .01, -.014, .001, -.004, '#dfe3e8'); b.box(.01, .01, .01, .014, .001, -.004, '#dfe3e8'); }), { s: .022 });
D('eraser', '지우개', mk(b => { b.rbox(.05, .018, .024, 0, 0, 0, '#ffffff', .005); b.rbox(.03, .0195, .0255, .006, 0, 0, '#3b7ddd', .003); }));
D('pencil', '연필', mk(b => { b.rod(.0045, .15, 0, .0045, 0, '#ffffff', 'x', 6); b.add(new T.ConeGeometry(.0045, .016, 6), '#f3d3a0', { x: .083, y: .0045, rz: -PI / 2 }); b.sph(.0018, .09, .0045, 0, '#222', { a: 6, b: 4 }); b.rod(.005, .012, -.08, .005, 0, '#ff9fb5', 'x', 8); }), { tint: ['#ffd23f', '#58b368', '#4c8dff', '#ff6b6b'], s: .03 });
D('candy', '사탕', mk(b => { b.sph(.014, 0, .014, 0, '#ffffff'); for (const s of [-1, 1]) b.add(new T.ConeGeometry(.01, .016, 6), '#ffffff', { x: s * .021, y: .014, rz: s * PI / 2 }); }), { tint: ['#ff6fa3', '#ffd34d', '#7ad97a'] });
D('glue', '딱풀', mk(b => { b.cyl(.014, .014, .07, 0, 0, 0, '#ffd23f', 12); b.cyl(.0145, .0145, .03, 0, .05, 0, '#2e9e5b', 12); }));
D('ddakji', '딱지', mk(b => { b.box(.08, .01, .08, 0, 0, 0, '#ffffff'); b.box(.056, .011, .056, 0, .0005, 0, '#fff4cf', { ry: PI / 4 }); }), { tint: ['#ff5f5f', '#4ea3ff', '#55c27a', '#ffb23e'], s: .042 });
D('tangerine', '귤', mk(b => { b.sph(.033, 0, .028, 0, '#ff9a2e', { sy: .84 }); b.add(new T.ConeGeometry(.007, .008, 5), '#3f8f4a', { y: .058 }); }));
D('milk', '우유', mk(b => { b.box(.06, .07, .06, 0, 0, 0, '#ffffff'); b.box(.061, .03, .061, 0, .015, 0, '#5ab4ff'); b.add(new T.CylinderGeometry(.035, .035, .06, 3), '#eaf4ff', { y: .083, rx: PI / 2, sz: .7 }); }));
D('ruler', '자', mk(b => { b.box(.2, .004, .035, 0, 0, 0, '#9fe3d0'); for (let i = 0; i < 10; i++) b.box(.001, .0045, .012, -.09 + i * .02, .0002, .01, '#25564a'); }), { s: .05 });
D('origami', '종이비행기', mk(b => { for (const s of [-1, 1]) b.add(new T.ConeGeometry(.05, .15, 3), '#ffffff', { x: s * .018, y: .02, rx: PI / 2, sy: 1, sz: .18, rz: s * .2 }); }), { tint: ['#ffffff', '#ffd1dc', '#cfe8ff'], s: .06 });
D('scissors', '안전가위', mk(b => { for (const s of [-1, 1]) { b.tor(.02, .006, s * .02, .007, -.05, '#ff7eb6', { rx: PI / 2 }); b.box(.012, .004, .08, s * .006, .005, .012, '#dfe5ec', { ry: s * .16 }); } }), { s: .055 });
D('book', '그림책', mk(b => { b.box(.17, .018, .23, 0, 0, 0, '#ffffff'); b.box(.165, .013, .226, .005, .0025, 0, '#fffdf4'); b.box(.1, .019, .07, 0, .0003, .05, '#fff3c4'); }), { tint: ['#ff6f61', '#3fa7d6', '#59cd90', '#fac05e', '#9d6bd6'] });
D('pcase', '필통', mk(b => { b.rbox(.21, .05, .08, 0, 0, 0, '#ffffff', .02); b.box(.18, .004, .006, 0, .049, 0, '#fff3a8'); }), { tint: ['#ff8fb8', '#7cc6ff', '#b18cff'] });
D('shoe', '실내화', mk(b => { b.rbox(.075, .05, .19, 0, 0, 0, '#ffffff', .024); b.rbox(.078, .014, .195, 0, 0, 0, '#ff8c42', .006); b.box(.05, .03, .07, 0, .035, -.04, '#55606e'); }));
D('cup', '컵', mk(b => { b.cyl(.04, .032, .09, 0, 0, 0, '#ffffff', 16); b.cyl(.034, .034, .004, 0, .088, 0, '#7a4b2a', 14); b.tor(.022, .006, .045, .045, 0, '#ffffff', {}); }), { tint: ['#ff9f9f', '#9fd0ff', '#c8f59f'] });
D('castanet', '캐스터네츠', mk(b => { b.sph(.035, 0, .015, 0, '#e8343f', { sy: .45 }); b.sph(.035, 0, .036, 0, '#2f6fe0', { sy: .45 }); }));
D('bottle', '물통', mk(b => { b.cyl(.034, .034, .17, 0, 0, 0, '#ffffff', 14); b.cyl(.02, .03, .04, 0, .17, 0, '#ffffff', 12); b.cyl(.021, .021, .024, 0, .2, 0, '#2c3440', 12); }), { tint: ['#47c2b1', '#ff8a5c', '#8b7bff'] });
D('recorder', '리코더', mk(b => { b.rod(.012, .3, 0, .013, 0, '#fff2d6', 'x', 10); b.rod(.015, .03, .06, .015, 0, '#6b4a34', 'x', 10); }), { s: .08 });
D('tambourine', '탬버린', mk(b => { b.cyl(.11, .11, .04, 0, 0, 0, '#e8343f', 22); b.cyl(.102, .102, .042, 0, .0005, 0, '#fff6df', 22); for (let i = 0; i < 6; i++) b.cyl(.016, .016, .03, Math.cos(i) * .112, .005, Math.sin(i) * .112, '#ffd34d', 8); }));
D('tissue', '휴지', mk(b => { b.rbox(.22, .08, .11, 0, 0, 0, '#9fd8c8', .01); b.add(new T.ConeGeometry(.04, .07, 5), '#ffffff', { y: .11, rz: .3 }); }));
D('teddy', '곰인형', mk(b => { const c = '#c98d52'; b.sph(.085, 0, .09, 0, c); b.sph(.07, 0, .21, 0, c); for (const s of [-1, 1]) { b.sph(.026, s * .05, .265, 0, c); b.sph(.035, s * .085, .12, .03, c); b.sph(.038, s * .05, .03, .07, c); b.sph(.008, s * .025, .222, .065, '#201612'); } b.sph(.028, 0, .195, .055, '#f0d0a5'); }));
D('tongtong', '통통이', bunny, { star: 1 });
D('globe', '지구본', mk(b => { b.cyl(.08, .09, .02, 0, 0, 0, '#6b4a34', 16); b.cyl(.01, .01, .08, 0, .02, 0, '#c9a34d', 8); b.sph(.12, 0, .2, 0, '#3b8bff'); for (const [a, y] of [[.3, .25], [1.6, .17], [3, .24], [4.4, .15], [5.4, .22]]) b.sph(.05, Math.cos(a) * .085, y, Math.sin(a) * .085, '#63c46d', { sy: .9 }); b.tor(.135, .006, 0, .2, 0, '#c9a34d', { arc: PI * 1.2, rz: -.4 }); }));
D('ballc', '탱탱볼', mk(b => { b.sph(.1, 0, .1, 0, '#ffffff', { a: 20 }); b.sph(.1015, 0, .1, 0, '#fff4b8', { sx: .5, a: 20 }); }), { tint: ['#ff5f7e', '#3fb8ff', '#ffb03b'] });
D('bag', '책가방', mk(b => { b.rbox(.28, .34, .15, 0, 0, 0, '#ffffff', .06); b.rbox(.22, .15, .06, 0, .03, .09, '#ffffff', .03); b.rbox(.27, .06, .16, 0, .27, .005, '#fff1c9', .03); for (const s of [-1, 1]) b.tor(.09, .016, s * .08, .18, -.07, '#4a5568', { ry: PI / 2, sx: .7 }); b.tor(.03, .008, 0, .35, 0, '#4a5568', {}); }), { tint: ['#ff6fa3', '#4c8dff', '#47b881', '#a678ff', '#ffb13d'] });
D('bin', '휴지통', mk(b => { b.cyl(.15, .12, .32, 0, 0, 0, '#5ec2b7', 18); b.cyl(.14, .14, .01, 0, .315, 0, '#345', 18); b.sph(.06, .03, .33, 0, '#fff'); }));
D('broom', '빗자루', mk(b => { b.rod(.012, .8, 0, .05, 0, '#d9a441', 'x', 8); b.rbox(.26, .07, .2, .5, 0, 0, '#3aa76d', .02); }), { s: .2 });
D('plant', '화분', mk(b => { b.cyl(.11, .08, .17, 0, 0, 0, '#d9744a', 14); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.sph(.05, Math.cos(a) * .09, .26 + (i % 3) * .06, Math.sin(a) * .09, i % 2 ? '#4caf68' : '#3b9657', { sy: 1.7, rz: Math.cos(a) * .5, a: 8, b: 6 }); } b.sph(.035, 0, .45, 0, '#ff7eb6'); }));
D('chair', '의자', mk(b => { b.rbox(.34, .03, .32, 0, .34, 0, '#e8b877', .012); b.rbox(.34, .17, .025, 0, .52, -.16, '#e8b877', .012); for (const x of [-1, 1]) { for (const z of [-1, 1]) b.cyl(.012, .012, .34, x * .14, 0, z * .13, '#9aa6b5', 7); b.cyl(.012, .012, .36, x * .14, .34, -.15, '#9aa6b5', 7); } }), { s: .34 });
D('desk', '책상', mk(b => { b.rbox(.64, .03, .44, 0, .56, 0, '#f0c98c', .012); b.box(.56, .11, .36, 0, .44, 0, '#c9d3de'); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(.015, .015, .46, x * .28, 0, z * .18, '#9aa6b5', 8); b.box(.17, .018, .22, -.15, .59, 0, '#ff8f7a'); b.rbox(.18, .04, .06, .16, .59, .1, '#7cc6ff', .015); }), { s: .5 });
D('locker', '사물함', mk(b => { b.rbox(1.5, .9, .36, 0, 0, 0, '#f4e3c3', .02); const c = ['#ffb3b3', '#ffe08a', '#a8e6a1', '#9fd3ff', '#d3b8ff']; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { b.rbox(.26, .25, .02, -.58 + i * .29, .05 + j * .28, .185, c[(i + j) % 5], .01); b.sph(.014, -.5 + i * .29, .17 + j * .28, .2, '#8a7a5a', { a: 8, b: 6 }); } }));
D('tdesk', '선생님 책상', mk(b => { b.rbox(1.4, .04, .7, 0, .72, 0, '#c98f56', .015); b.box(.4, .7, .62, -.45, 0, 0, '#dcae78'); b.box(.06, .7, .62, .62, 0, 0, '#dcae78'); b.rbox(.5, .32, .03, .1, .82, -.1, '#2a2f38', .01); b.cyl(.03, .08, .06, .1, .76, -.1, '#2a2f38', 10); b.cyl(.04, .035, .09, .5, .76, .15, '#ff8a8a', 12); }));
D('board', '칠판', mk(b => { b.rbox(3.4, 1.25, .09, 0, .62, 0, '#c89b63', .02); b.box(3.2, 1.06, .02, 0, .72, .045, '#2f6b52'); for (let i = 0; i < 3; i++) { b.box(.5, .035, .012, -1.1 + i * .7, 1.5 - i * .18, .055, '#f5fff8'); b.box(.36, .035, .012, -1.05 + i * .7, 1.38 - i * .18, .055, '#ffe9a8'); } b.tor(.14, .014, 1.1, 1.25, .055, '#ffd1dc', {}); b.rbox(3.2, .04, .12, 0, .6, .08, '#a97c48', .01); for (const s of [-1, 1]) b.box(.07, .62, .4, s * 1.3, 0, 0, '#8b93a0'); }), { s: 1.1 });
D('piano', '풍금', mk(b => { b.rbox(1.1, .85, .45, 0, 0, 0, '#7b4a2c', .03); b.box(1, .05, .2, 0, .55, .28, '#fffdf4'); for (let i = 0; i < 9; i++) b.box(.04, .03, .12, -.44 + i * .11, .6, .25, '#222'); b.box(1.04, .05, .24, 0, .5, .28, '#7b4a2c'); }));
D('tv', '큰 텔레비전', mk(b => { b.rbox(1.3, .76, .06, 0, .55, 0, '#1e2229', .02); b.box(1.22, .68, .01, 0, .59, .032, '#5fc8ff', { w: 2 }); b.sph(.12, -.3, .85, .034, '#fff3a8', { sz: .08, w: 2 }); b.box(.7, .5, .4, 0, 0, 0, '#3b4250'); b.cyl(.04, .04, .1, 0, .48, 0, '#1e2229', 8); }), { s: .75 });
D('wall', '교실 벽', mk(b => { b.box(2.7, 1.0, .12, 0, 0, 0, '#ffe9c4'); b.box(2.72, .3, .14, 0, 0, 0, '#a9d8c2'); b.box(2.72, .06, .17, 0, 1, 0, '#c89b63'); }), { s: 1.35 });
// 운동장
D('snowb', '눈뭉치', mk(b => { b.add(new T.IcosahedronGeometry(.09, 2), '#f5f9ff', { y: .085 }); }));
D('glove', '장갑 한 짝', mk(b => { b.rbox(.1, .035, .13, 0, 0, 0, '#ffffff', .016); b.rbox(.04, .03, .07, .065, 0, .01, '#ffffff', .013, { ry: -.5 }); b.rbox(.1, .04, .04, 0, 0, -.075, '#fff3cf', .012); }), { tint: ['#ff5c6c', '#4c8dff', '#ffd23f'] });
D('soccer', '축구공', mk(b => { b.sph(.12, 0, .12, 0, '#ffffff', { a: 20, b: 14 }); for (let i = 0; i < 12; i++) { const y = 1 - (i + .5) / 6, a = i * 2.4, r = Math.sqrt(1 - y * y); b.sph(.033, Math.cos(a) * r * .1, .12 + y * .1, Math.sin(a) * r * .1, '#262a31', { a: 6, b: 5 }); } }));
D('basket', '농구공', mk(b => { b.sph(.125, 0, .125, 0, '#e9762b', { a: 20, b: 14 }); b.tor(.125, .004, 0, .125, 0, '#3a2012', {}); b.tor(.125, .004, 0, .125, 0, '#3a2012', { ry: PI / 2 }); }));
D('cone', '고깔', mk(b => { b.box(.3, .03, .3, 0, 0, 0, '#ff7a2e'); b.cyl(.02, .12, .45, 0, .03, 0, '#ff7a2e', 14); b.cyl(.055, .077, .1, 0, .2, 0, '#fff', 14); }));
D('sled', '눈썰매', mk(b => { b.rbox(.5, .1, .95, 0, .03, 0, '#ffffff', .05); b.rbox(.38, .06, .7, 0, .1, 0, '#3a4354', .03); b.tor(.1, .012, 0, .1, .5, '#ffe14d', { rx: 1 }); }), { tint: ['#ff4d6d', '#3b8bff', '#ffb13d'] });
D('kick', '킥보드', mk(b => { b.rbox(.12, .03, .6, 0, .07, 0, '#7ee0c0', .012); b.cyl(.014, .014, .75, 0, .08, .28, '#dfe3e8', 8); b.rod(.016, .36, 0, .83, .28, '#ff6fa3', 'x', 8); for (const z of [-.28, .3]) b.rod(.055, .03, 0, .055, z, '#23252b', 'x', 12); }));
D('hydrant', '소화전', mk(b => { b.cyl(.12, .14, .55, 0, 0, 0, '#e8343f', 12); b.sph(.125, 0, .56, 0, '#e8343f'); b.rod(.05, .36, 0, .38, 0, '#ffd34d', 'x', 10); }));
D('bike', '자전거', mk(b => { for (const z of [-.48, .48]) { b.tor(.28, .022, 0, .3, z, '#23252b', { ry: PI / 2, b: 24 }); b.rod(.03, .07, 0, .3, z, '#c9ced6', 'x', 8); } const t = (y1, z1, y2, z2) => { const L = Math.hypot(y2 - y1, z2 - z1); b.add(new T.CylinderGeometry(.02, .02, L, 7), '#ff5c9d', { y: (y1 + y2) / 2, z: (z1 + z2) / 2, rx: Math.atan2(z2 - z1, y2 - y1) }); }; t(.3, -.48, .32, 0); t(.32, 0, .75, .36); t(.3, -.48, .74, -.16); t(.74, -.16, .32, 0); t(.74, -.16, .75, .36); t(.3, .48, .92, .34); b.rbox(.12, .05, .24, 0, .78, -.17, '#23252b', .02); b.rod(.016, .5, 0, .94, .33, '#23252b', 'x', 7); b.rbox(.26, .18, .2, 0, .72, .55, '#e9c793', .03); }), { s: .62 });
D('bench', '벤치', mk(b => { for (let i = 0; i < 3; i++) { b.box(1.6, .05, .12, 0, .42, -.16 + i * .15, '#b57a45'); b.box(1.6, .1, .04, 0, .58 + i * .14, -.25, '#b57a45'); } for (const s of [-1, 1]) b.box(.08, .95, .5, s * .65, 0, -.03, '#4a5364', { sy: .5 }); }), { s: .85 });
D('dog', '강아지', dog('#d9a066', '#a8703f'), { move: 1 });
D('dungi', '둥이', dog('#f6efe6', '#e6d8c6', 1), { star: 1, move: 1 });
D('cat', '고양이', cat, { move: 1 });
D('pigeon', '비둘기', pigeon, { move: 1 });
D('snowman', '눈사람', mk(b => { b.add(new T.IcosahedronGeometry(.48, DET.lo ? 1 : 3), '#f5f9ff', { y: .44 }); b.add(new T.IcosahedronGeometry(.33, DET.lo ? 1 : 3), '#f8fbff', { y: 1.08 }); b.add(new T.ConeGeometry(.045, .26, 8), '#ff8a2b', { y: 1.08, z: .42, rx: PI / 2 }); for (const s of [-1, 1]) { b.sph(.035, s * .12, 1.17, .29, '#222'); b.add(new T.CylinderGeometry(.015, .022, .6, 5), '#6b4a34', { x: s * .6, y: .68, rz: -s * 1.05 }); } for (let i = 0; i < 3; i++) b.sph(.032, 0, .35 + i * .17, .46 - Math.abs(i - 1) * .03, '#e8343f'); b.tor(.27, .065, 0, .84, 0, '#e8343f', { rx: PI / 2 }); b.cyl(.2, .26, .24, 0, 1.33, 0, '#3b6bd9', 14); b.sph(.07, 0, 1.6, 0, '#fff'); }));
D('hoop', '농구대', mk(b => { b.box(.9, .25, .9, 0, 0, 0, '#4a5364'); b.cyl(.07, .07, 2.6, 0, .2, 0, '#3b6bd9', 10); b.box(1.5, .95, .06, 0, 2.3, .35, '#ffffff'); b.box(.55, .4, .065, 0, 2.45, .352, '#ff8a5c'); b.box(.07, .07, .4, 0, 2.6, .15, '#3b6bd9'); b.tor(.23, .018, 0, 2.38, .64, '#ff5a2b', { rx: PI / 2 }); }), { s: 1.3, col: .45 });
D('swing', '그네', mk(b => { for (const x of [-1.6, 1.6]) for (const s of [-1, 1]) b.add(new T.CylinderGeometry(.05, .05, 2.5, 8), '#ff5c6c', { x, y: 1.16, z: s * .42, rx: -s * .34 }); b.rod(.055, 3.4, 0, 2.3, 0, '#ffd23f', 'x', 10); for (const x of [-.75, .75]) { b.rbox(.45, .05, .2, x, .5, 0, '#3b8bff', .02); for (const s of [-1, 1]) b.cyl(.012, .012, 1.78, x + s * .2, .52, 0, '#9aa6b5', 5); } }), { s: 2 });
D('seesaw', '시소', mk(b => { b.add(new T.CylinderGeometry(.3, .3, .3, 3), '#ffd23f', { y: .22, rx: PI / 2 }); b.rbox(3, .08, .26, 0, .48, 0, '#47b881', .03, { rz: .16 }); for (const s of [-1, 1]) { b.cyl(.02, .02, .3, s * 1.15, .55 + s * .18, 0, '#ff5c6c', 7); b.rod(.02, .3, s * 1.15, .85 + s * .18, 0, '#ff5c6c', 'z', 7); } }), { s: 1.05 });
D('slide', '미끄럼틀', mk(b => { b.rbox(1.3, .12, 1.3, 0, 1.5, -.9, '#ffcf3f', .04); for (const x of [-.58, .58]) for (const z of [-1.45, -.35]) b.cyl(.05, .05, 2.6, x, 0, z, '#3b8bff', 8); b.add(new T.ConeGeometry(1.15, .85, 4), '#ff5c6c', { y: 3, z: -.9, ry: PI / 4 }); b.rbox(.66, .07, 2.6, 0, .78, .95, '#ff8fb8', .03, { rx: .62 }); for (const s of [-1, 1]) b.rbox(.06, .22, 2.6, s * .34, .78, .97, '#ff6b9d', .03, { rx: .62 }); for (let i = 0; i < 5; i++) b.rod(.03, .7, 0, .25 + i * .3, -1.7 - (4 - i) * .07, '#47b881', 'x', 7); }), { s: 2.2 });
D('jungle', '정글짐', mk(b => { const c = ['#ff5c6c', '#ffd23f', '#3b8bff', '#47b881']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { b.cyl(.03, .03, 2, -1 + i * .66, 0, -1 + j * .66, c[i], 6); if (j < 3) { b.rod(.03, 2, 0, .6 + j * .65, -1 + i * .66, c[(i + 1) % 4], 'x', 6); b.rod(.03, 2, -1 + i * .66, .6 + j * .65, 0, c[(i + 2) % 4], 'z', 6); } } }), { s: 2 });
D('goal', '축구 골대', mk(b => { for (const s of [-1, 1]) { b.cyl(.06, .06, 2, s * 1.9, 0, 0, '#ffffff', 8); b.add(new T.CylinderGeometry(.03, .03, 2.3, 6), '#dfe3e8', { x: s * 1.9, y: 1, z: -.58, rx: .52 }); } b.rod(.06, 3.9, 0, 2, 0, '#ffffff', 'x', 8); for (let i = 0; i < 10; i++) b.add(new T.CylinderGeometry(.009, .009, 2.3, 4), '#eef2f7', { x: -1.7 + i * .38, y: 1, z: -.58, rx: .52 }); for (let i = 1; i < 6; i++) b.rod(.009, 3.8, 0, i * .36, -1.16 + i * .21, '#eef2f7', 'x', 4); }), { s: 2.1 });
D('flag', '학교 깃대', mk(b => { b.cyl(.6, .7, .35, 0, 0, 0, '#c9ced6', 10); b.cyl(.05, .07, 7, 0, .3, 0, '#e5e9ef', 8); b.box(1.7, 1.1, .03, .9, 6, 0, '#ffe9a0'); b.add(new T.ConeGeometry(.32, .6, 3), '#3a8f5c', { x: .9, y: 6.6, sz: .1 }); }), { s: 2, col: .5 });

// ───── 더 다양한 물건 ─────
const R5 = ['#ff5f6d', '#ffc93c', '#4ea8ff', '#5ed18a', '#b58bff', '#ff94c9'];
D('button', '단추', mk(b => { b.cyl(.011, .011, .005, 0, 0, 0, '#ffffff', 14); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(.0016, .0016, .0055, x * .0035, 0, z * .0035, '#3a3a44', 5); }), { tint: R5, s: .016 });
D('block', '장난감 블록', mk(b => { b.rbox(.032, .019, .032, 0, 0, 0, '#ffffff', .002); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(.005, .005, .005, x * .008, .019, z * .008, '#ffffff', 10); }), { tint: R5 });
D('blockl', '긴 블록', mk(b => { b.rbox(.064, .019, .032, 0, 0, 0, '#ffffff', .002); for (let i = 0; i < 4; i++) for (const z of [-1, 1]) b.cyl(.005, .005, .005, -.024 + i * .016, .019, z * .008, '#ffffff', 10); }), { tint: R5 });
D('dice', '주사위', mk(b => { b.rbox(.022, .022, .022, 0, 0, 0, '#ffffff', .004); b.sph(.0035, 0, .0222, 0, '#e8343f', { a: 8, b: 6, sy: .3 }); for (const x of [-1, 1]) for (const y of [-1, 1]) b.sph(.002, x * .005, .011 + y * .005, .0112, '#23252b', { a: 6, b: 4, sz: .3 }); }));
D('top', '팽이', mk(b => { b.add(new T.ConeGeometry(.024, .026, 16), '#ffffff', { y: .013, rx: PI }); b.cyl(.024, .024, .007, 0, .026, 0, '#ffd34d', 16); b.cyl(.003, .003, .016, 0, .033, 0, '#7b4a2c', 6); }), { tint: R5 });
D('domino', '도미노', mk(b => b.rbox(.024, .046, .008, 0, 0, 0, '#ffffff', .002)), { tint: R5, s: .024 });
D('jelly', '곰젤리', mk(b => { b.sph(.008, 0, .008, 0, '#ffffff', { sy: 1.1 }); b.sph(.0065, 0, .019, 0, '#ffffff'); for (const s of [-1, 1]) b.sph(.0026, s * .004, .025, 0, '#ffffff', { a: 6, b: 5 }); }), { tint: ['#ff5a5f', '#ffb52e', '#6edb6e', '#ffe14d'] });
D('sticker', '별 스티커', mk(b => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * (Math.PI * 2) + PI / 2, r = i % 2 ? .008 : .018; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } b.add(new T.ExtrudeGeometry(s, { depth: .002, bevelEnabled: false }).deleteAttribute('uv'), '#ffffff', { rx: -PI / 2 }); }), { tint: ['#ffd23f', '#ff7eb6', '#7ad0ff'], s: .02 });
D('lolli', '막대사탕', mk(b => { b.rod(.0016, .07, 0, .004, 0, '#ffffff', 'x', 6); b.cyl(.017, .017, .009, .045, 0, 0, '#ffffff', 16); b.tor(.01, .002, .045, .009, 0, '#fff3c4', { rx: PI / 2 }); }), { tint: R5, s: .026 });
D('choco', '초콜릿', mk(b => { b.box(.07, .008, .038, 0, 0, 0, '#5a3321'); for (let i = 0; i < 4; i++) for (const z of [-1, 1]) b.rbox(.0145, .004, .0155, -.0255 + i * .017, .008, z * .009, '#6d4029', .002); b.box(.032, .0095, .041, .022, -.0005, 0, '#e8343f'); }), { s: .032 });
D('cookie', '쿠키', mk(b => { b.cyl(.024, .025, .009, 0, 0, 0, '#d79a55', 16); for (let i = 0; i < 6; i++) b.sph(.0035, Math.cos(i * 2.4) * .014, .0095, Math.sin(i * 2.4) * .014, '#4b2a1a', { a: 6, b: 5 }); }));
D('brush', '그림붓', mk(b => { b.rod(.0042, .13, 0, .006, 0, '#d9a441', 'x', 7); b.rod(.0055, .018, .072, .006, 0, '#c9ced6', 'x', 8); b.add(new T.ConeGeometry(.0058, .026, 8), '#ffffff', { x: .093, y: .006, rz: -PI / 2 }); }), { tint: R5, s: .034 });
D('paint', '물감', mk(b => { b.rod(.011, .06, 0, .011, 0, '#ffffff', 'x', 10); b.box(.006, .003, .026, -.034, .01, 0, '#e9eef3'); b.rod(.0055, .013, .036, .011, 0, '#2c3038', 'x', 8); }), { tint: R5 });
D('cap', '병뚜껑', mk(b => { b.cyl(.015, .016, .007, 0, 0, 0, '#ffffff', 12); }), { tint: R5, s: .018 });
D('acorn', '도토리', mk(b => { b.sph(.011, 0, .011, 0, '#b87333', { sy: 1.25 }); b.sph(.0118, 0, .019, 0, '#6b4a2c', { sy: .6 }); b.cyl(.0015, .0015, .007, 0, .024, 0, '#4a3018', 5); }));
D('yoyo', '요요', mk(b => { for (const s of [-1, 1]) b.rod(.027, .011, s * .008, .027, 0, '#ffffff', 'x', 16); b.rod(.008, .03, 0, .027, 0, '#ffe9a0', 'x', 8); }), { tint: R5 });
D('onigiri', '삼각김밥', mk(b => { const s = new T.Shape(); s.moveTo(-.036, 0); s.lineTo(.036, 0); s.quadraticCurveTo(.042, .006, .036, .016); s.lineTo(.006, .062); s.quadraticCurveTo(0, .068, -.006, .062); s.lineTo(-.036, .016); s.quadraticCurveTo(-.042, .006, -.036, 0); b.add(new T.ExtrudeGeometry(s, { depth: .028, bevelEnabled: false }).translate(0, 0, -.014).deleteAttribute('uv'), '#fbfbf6'); b.box(.03, .03, .0295, 0, 0, 0, '#1f2b22'); }));
D('apple', '사과', mk(b => { b.sph(.036, 0, .034, 0, '#e8343f', { sy: .93 }); b.cyl(.002, .002, .016, 0, .063, 0, '#5a3a22', 5); b.sph(.009, .009, .074, 0, '#58b368', { sy: .35 }); }));
D('banana', '바나나', mk(b => { b.add(new T.TorusGeometry(.055, .013, 8, 12, PI * .75), '#ffd93b', { rx: -PI / 2, y: .013 }); }), { s: .05 });
D('bung', '붕어빵', mk(b => { b.sph(.038, 0, .018, 0, '#d98d3e', { sx: 1.55, sy: .5, sz: .85 }); b.add(new T.ConeGeometry(.026, .035, 4), '#c97c30', { x: -.066, y: .018, rz: -PI / 2, sz: .5 }); b.sph(.004, .037, .032, .012, '#402412', { a: 6, b: 5 }); }));
D('hoppang', '호빵', mk(b => { b.sph(.042, 0, .012, 0, '#fff8ec', { sy: .95 }); b.cyl(.043, .043, .006, 0, 0, 0, '#f0e2c8', 14); }));
D('potato', '군고구마', mk(b => { b.sph(.034, 0, .027, 0, '#8a4a5a', { sx: 1.9, sy: .8 }); b.sph(.022, .03, .038, 0, '#ffc44d', { sx: 1.2, sy: .55 }); }));
D('can', '음료수 캔', mk(b => { b.cyl(.031, .031, .105, 0, .004, 0, '#ffffff', 16); b.cyl(.027, .031, .005, 0, 0, 0, '#c9ced6', 14); b.cyl(.027, .03, .006, 0, .108, 0, '#dfe3e8', 14); b.cyl(.0315, .0315, .03, 0, .04, 0, '#fff6df', 16); }), { tint: ['#e8343f', '#2f6fd6', '#2fae6b', '#ff8a2e'] });
D('pcup', '종이컵', mk(b => { b.cyl(.036, .026, .082, 0, 0, 0, '#ffffff', 14); b.cyl(.0335, .029, .03, 0, .026, 0, '#ffb7c5', 14); }));
D('notebook', '공책', mk(b => { b.box(.15, .009, .2, 0, 0, 0, '#ffffff'); b.box(.1, .0095, .05, 0, .0002, -.04, '#ffffff'); b.box(.014, .0098, .2, -.068, 0, 0, '#4a5568'); }), { tint: ['#9fd3ff', '#ffc4d6', '#c8f0b0', '#ffe49a'], s: .065 });
D('sketch', '스케치북', mk(b => { b.box(.3, .012, .22, 0, 0, 0, '#fffdf4'); b.box(.3, .013, .03, 0, 0, -.1, '#ff8f7a'); b.sph(.035, -.05, .012, .02, '#ffd34d', { sy: .08 }); b.box(.06, .0135, .05, .07, 0, .03, '#7cc6ff'); }), { s: .1 });
D('glue2', '물풀', mk(b => { b.rbox(.045, .1, .026, 0, 0, 0, '#dff2ff', .01); b.cyl(.01, .014, .024, 0, .1, 0, '#ff6b6b', 10); }));
D('robot', '장난감 로봇', mk(b => { b.rbox(.09, .09, .06, 0, .055, 0, '#ffffff', .012); b.rbox(.07, .055, .055, 0, .155, 0, '#dfe6ee', .012); for (const s of [-1, 1]) { b.rbox(.026, .06, .035, s * .025, 0, 0, '#5a6475', .006); b.rbox(.022, .075, .03, s * .06, .065, 0, '#5a6475', .008); b.sph(.008, s * .017, .185, .028, '#4fe0ff', { a: 8, b: 6, w: 2 }); } b.cyl(.003, .003, .03, 0, .21, 0, '#5a6475', 5); b.sph(.008, 0, .245, 0, '#ff4d4d', { a: 8, b: 6 }); b.rbox(.045, .03, .005, 0, .09, .031, '#ffd34d', .002); }), { tint: R5 });
D('dino', '공룡 인형', mk(b => { const c = '#6fcf7c'; b.sph(.06, 0, .085, 0, c, { sz: 1.35 }); b.sph(.045, 0, .17, .07, c, { sz: 1.25 }); b.add(new T.ConeGeometry(.036, .14, 8), c, { y: .07, z: -.12, rx: -1.7 }); for (const s of [-1, 1]) { b.cyl(.02, .024, .05, s * .035, 0, .02, c, 8); b.sph(.007, s * .026, .185, .105, '#201612', { a: 6, b: 5 }); } for (let i = 0; i < 4; i++) b.add(new T.ConeGeometry(.016, .032, 4), '#ffb33d', { y: .165 - i * .022 + (i ? 0 : .05), z: .04 - i * .045 }); }));
D('ttrain', '장난감 기차', mk(b => { b.rbox(.07, .05, .15, 0, .025, 0, '#3b8bff', .01); b.rbox(.065, .06, .05, 0, .07, -.045, '#ff5c6c', .01); b.cyl(.013, .01, .04, 0, .075, .045, '#ffd23f', 10); for (const z of [-.05, 0, .05]) b.rod(.02, .084, 0, .02, z, '#2c3038', 'x', 12); }));
D('mcar', '미니카', mk(b => { b.rbox(.034, .016, .075, 0, .006, 0, '#ffffff', .006, { w: 9 }); b.rbox(.028, .014, .036, 0, .02, -.004, '#131a26', .006, { w: 10 }); for (const z of [-.023, .023]) b.rod(.0085, .037, 0, .0085, z, '#1c1e24', 'x', 10); }), { tint: R5 });
D('shuttle', '셔틀콕', mk(b => { b.sph(.013, 0, .013, 0, '#ffffff'); b.cyl(.032, .012, .05, 0, .016, 0, '#eef3fa', 10); }));
D('racket', '배드민턴채', mk(b => { b.tor(.1, .007, .2, .008, 0, '#ff5c6c', { rx: PI / 2, sx: 1.2 }); b.rod(.005, .24, -.03, .008, 0, '#dfe3e8', 'x', 6); b.rod(.011, .13, -.2, .011, 0, '#2c3038', 'x', 8); for (let i = -3; i <= 3; i++) { b.box(.2, .0012, .0012, .2, .008, i * .026, '#ffffff'); b.box(.0012, .0012, .17, .2 + i * .03, .008, 0, '#ffffff'); } }), { s: .15 });
D('bat', '야구 방망이', mk(b => { b.rod(.014, .62, 0, .032, 0, '#d9a45c', 'x', 10, { r2: .032 }); }), { s: .17 });
D('mitt', '야구 글러브', mk(b => { b.sph(.1, 0, .05, 0, '#a8642f', { sy: .5 }); for (let i = 0; i < 4; i++) b.add(new T.CapsuleGeometry(.024, .07, 3, 7), '#b9733a', { x: -.055 + i * .037, y: .05, z: -.1, rx: PI / 2 - .2 }); b.sph(.037, 0, .1, .01, '#ffffff'); }));
D('hula', '훌라후프', mk(b => { b.tor(.38, .014, 0, .014, 0, '#ffffff', { rx: PI / 2, b: 32 }); for (let i = 0; i < 8; i++) b.tor(.38, .0145, 0, .014, 0, '#fff7b0', { rx: PI / 2, arc: .3, rz: i * .785, b: 4 }); }), { tint: R5, s: .22 });
D('rope', '줄넘기', mk(b => { b.tor(.11, .006, 0, .006, 0, '#4c8dff', { rx: PI / 2 }); b.tor(.085, .006, .02, .014, .01, '#4c8dff', { rx: PI / 2 }); for (const s of [-1, 1]) b.rod(.012, .11, s * .1, .013, .09, '#ff7eb6', 'x', 8); }), { s: .1 });
D('hat', '털모자', mk(b => { b.add(new T.SphereGeometry(.11, 16, 8, 0, PI * 2, 0, PI / 2), '#ffffff', { y: .035 }); b.tor(.105, .022, 0, .024, 0, '#fff4dd', { rx: PI / 2 }); b.sph(.036, 0, .165, 0, '#fff4dd'); }), { tint: R5 });
D('scarf', '목도리', mk(b => { b.tor(.1, .035, 0, .033, 0, '#ffffff', { rx: PI / 2, sy: .9 }); b.rbox(.08, .02, .28, .12, 0, .1, '#ffffff', .009, { ry: .5 }); b.rbox(.082, .021, .03, .185, 0, .2, '#fff4dd', .008, { ry: .5 }); }), { tint: R5, s: .14 });
D('umb', '우산', mk(b => { b.add(new T.ConeGeometry(.34, .16, 10, 1, true), '#ffffff', { y: .34, x: .03, rz: .75 }); b.rod(.008, .6, -.06, .2, 0, '#9aa6b5', 'y', 6, { rz: 0 }); b.add(new T.ConeGeometry(.335, .15, 10, 1, true), '#e9eef8', { y: .33, x: .025, rz: .75 }); }), { tint: R5, s: .3 });
D('lunch', '도시락', mk(b => { b.rbox(.18, .055, .12, 0, 0, 0, '#ff9fb5', .016); b.rbox(.182, .018, .122, 0, .05, 0, '#ffffff', .008); b.rbox(.03, .078, .126, .045, -.002, 0, '#7cc6ff', .004); }));
D('duck', '눈오리', mk(b => { b.sph(.05, 0, .045, 0, '#f3f8ff', { sz: 1.25, sy: .9 }); b.sph(.033, 0, .105, .03, '#f7fbff'); b.add(new T.ConeGeometry(.011, .024, 6), '#ff9d2e', { y: .102, z: .069, rx: PI / 2 }); for (const s of [-1, 1]) b.sph(.0045, s * .014, .114, .057, '#23252b', { a: 6, b: 5 }); b.add(new T.ConeGeometry(.018, .035, 5), '#f3f8ff', { y: .065, z: -.065, rx: -1 }); }));
D('leaf', '솔방울', mk(b => { b.sph(.024, 0, .027, 0, '#7a5236', { sy: 1.2 }); for (let i = 0; i < 14; i++) b.add(new T.ConeGeometry(.009, .014, 4), '#96694a', { x: Math.cos(i * 2.4) * .021, y: .01 + i * .0028, z: Math.sin(i * 2.4) * .021, rz: -Math.cos(i * 2.4) * 1.2, rx: Math.sin(i * 2.4) * 1.2 }); }));
D('gift', '선물상자', mk(b => { b.rbox(.3, .22, .3, 0, 0, 0, '#ffffff', .012); b.rbox(.32, .06, .32, 0, .2, 0, '#ffffff', .012); b.box(.05, .265, .325, 0, 0, 0, '#ffe9a0'); b.box(.325, .265, .05, 0, 0, 0, '#ffe9a0'); for (const s of [-1, 1]) b.tor(.045, .014, s * .045, .295, 0, '#ffe9a0', { rz: s * .4, sx: 1.2 }); }), { tint: R5 });
D('parcel', '택배상자', mk(b => { b.rbox(.42, .3, .34, 0, 0, 0, '#c99a62', .01); b.box(.06, .302, .342, 0, 0, 0, '#e3c79a'); b.box(.12, .08, .003, .11, .14, .17, '#ffffff'); }));
D('crate', '귤 상자', mk(b => { b.rbox(.5, .22, .36, 0, 0, 0, '#d8b070', .012); for (let i = 0; i < 15; i++) b.sph(.045, -.19 + (i % 5) * .095, .22 + (i % 2) * .012, -.11 + (i / 5 | 0) * .11, '#ff9a2e', { sy: .85, a: 9, b: 7 }); }));
D('trash', '쓰레기봉투', mk(b => { b.sph(.2, 0, .17, 0, '#f4f7f2', { sy: .9, a: 10, b: 7 }); b.add(new T.ConeGeometry(.06, .12, 7), '#f4f7f2', { y: .38 }); b.tor(.03, .012, 0, .34, 0, '#58b368', { rx: PI / 2 }); }));
D('shovel', '눈삽', mk(b => { b.rod(.014, .9, 0, .05, 0, '#c99a62', 'x', 7); b.rbox(.34, .03, .4, .55, 0, 0, '#3b8bff', .012); }), { s: .24 });
D('jar', '장독', mk(b => { b.sph(.24, 0, .24, 0, '#6b4330', { sy: 1.08, a: 18, b: 12 }); b.cyl(.15, .15, .06, 0, .44, 0, '#5a3626', 16); b.cyl(.17, .18, .04, 0, .49, 0, '#7a4f3a', 16); b.cyl(.16, .17, .03, 0, .53, 0, '#f4f8ff', 16); }));
D('milkbox', '우유 상자', mk(b => { b.box(.36, .26, .36, 0, 0, 0, '#3fae6b'); for (let i = 0; i < 9; i++) b.box(.1, .05, .1, -.11 + (i % 3) * .11, .25, -.11 + (i / 3 | 0) * .11, '#ffffff'); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(.06, .17, .004, -.125 + i * .083, .05, s * .181, '#2c8a52'); }));
D('pot', '큰 화분', mk(b => { b.rbox(.7, .32, .3, 0, 0, 0, '#a8644a', .03); for (let i = 0; i < 9; i++) b.sph(.085, -.28 + i * .07, .38 + (i % 3) * .04, (i % 2 - .5) * .1, i % 3 ? '#4c9a63' : '#f2f7ff', { a: 8, b: 6 }); }));
D('recycle', '분리수거함', mk(b => { ['#3b8bff', '#47b881', '#ffb13d'].forEach((c, i) => { b.rbox(.46, .8, .5, -.5 + i * .5, 0, 0, c, .04); b.rbox(.48, .1, .52, -.5 + i * .5, .78, 0, '#f4f8ff', .03); b.cyl(.09, .09, .02, -.5 + i * .5, .5, .245, '#23303f', 14, { rx: 0, sz: .2 }); }); }));
D('xbox', '놀이 매트', mk(b => { for (let i = 0; i < 4; i++) b.rbox(.5, .025, .5, (i % 2 - .5) * .5, 0, ((i >> 1) - .5) * .5, R5[i], .008); }), { s: .3 });
// 거리
D('sign', '표지판', mk(b => { b.cyl(.04, .04, 2.3, 0, 0, 0, '#aeb7c2', 8); b.add(new T.CylinderGeometry(.34, .34, .04, 3), '#ffd23f', { y: 2.35, rx: PI / 2 }); b.sph(.09, 0, 2.33, .03, '#333', { sz: .2 }); }), { s: .75, col: .2 });
D('lamp', '가로등', mk(b => { b.cyl(.07, .12, 5.6, 0, 0, 0, '#56606e', 8); b.rod(.05, 1.3, .6, 5.6, 0, '#56606e', 'x', 7); b.rbox(.7, .14, .26, 1.1, 5.45, 0, '#fff2b8', .05, { w: 2 }); }), { s: 1.6, col: .25 });
D('signal', '신호등', mk(b => { b.cyl(.09, .12, 5, 0, 0, 0, '#56606e', 8); b.rod(.06, 3, 1.5, 4.9, 0, '#56606e', 'x', 7); b.rbox(1.5, .42, .24, 2.3, 4.7, 0, '#23272e', .08); ['#ff4b4b', '#ffcf3f', '#3fe08a'].forEach((c, i) => b.sph(.14, 1.85 + i * .45, 4.91, .12, c, { sz: .5, w: 2 })); }), { s: 2.2, col: .3 });
D('mailbox', '우체통', mk(b => { b.rbox(.5, 1, .42, 0, .2, 0, '#e8343f', .1); b.box(.44, .2, .36, 0, 0, 0, '#a8232d'); b.box(.3, .05, .02, 0, .95, .215, '#3a1014'); b.rbox(.54, .12, .46, 0, 1.15, 0, '#ffffff', .05); }));
D('vending', '자판기', mk(b => { b.rbox(1, 1.85, .75, 0, 0, 0, '#e8452c', .06); b.box(.72, .95, .02, -.06, .75, .375, '#eaf6ff', { w: 2 }); for (let i = 0; i < 9; i++) b.cyl(.05, .05, .2, -.3 + (i % 3) * .24, .82 + (i / 3 | 0) * .29, .4, ['#4c8dff', '#ffd23f', '#47b881'][i % 3], 8); b.box(.6, .18, .02, -.06, .3, .376, '#3a1a14'); }));
D('snack', '떡볶이 포장마차', mk(b => { b.rbox(2.6, .9, 1.4, 0, 0, 0, '#ff7043', .05); b.box(2.3, .06, 1.1, 0, .9, 0, '#ded2c2'); b.sph(.45, -.6, .92, .1, '#e33b1e', { sy: .25 }); b.sph(.4, .55, .92, .1, '#e8b86a', { sy: .25 }); for (const x of [-1.2, 1.2]) for (const z of [-.6, .6]) b.cyl(.03, .03, 1.5, x, .9, z, '#dfe3e8', 6); for (let i = 0; i < 7; i++) b.box(.42, .06, 1.8, -1.26 + i * .42, 2.35, .05, i % 2 ? '#ffffff' : '#ff4f5e', { rx: .12 }); }));
D('stop', '버스정류장', mk(b => { b.box(4, .12, 1.5, 0, 2.5, 0, '#3b6bd9'); b.box(3.8, 2.3, .05, 0, .2, -.65, '#bfe0f2'); for (const s of [-1, 1]) for (const z of [-.6, .6]) b.cyl(.05, .05, 2.5, s * 1.85, 0, z, '#8a94a2', 7); b.box(2.6, .08, .4, 0, .5, -.35, '#c99a62'); b.rbox(.9, 1.5, .12, 1.4, .7, -.56, '#fff8e6', .03, { w: 2 }); b.rbox(3.6, .14, 1.4, 0, 2.62, 0, '#ffffff', .06); }));
D('person1', '동네 아저씨', adult('#54627a', '#1e1611', '#d9a441'), { move: 1 });
D('person2', '동네 아주머니', adult('#c25b7a', '#3a241a', '#fff0d2', 'bob'), { move: 1 });
D('grandma', '할머니', adult('#8d6bb0', '#c9c4c0', '#ffd1dc', 'bob'), { move: 1 });
const crowd = (suit, hair, acc, st, H) => { const b = new B(); for (const s of [-1, 1]) { b.box(.11, .3, .13, s * .085, 0, 0, '#2c3040'); b.box(.1, .36, .11, s * .23, .42, .02, suit); } b.cyl(.17, .21, .5, 0, .28, 0, suit, 9); b.add(new T.SphereGeometry(.2, 9, 6), '#f3c9a4', { y: .95, z: .01 }); b.add(new T.SphereGeometry(.222, 9, 4, 0, PI * 2, 0, PI * .5), hair, { y: .97, z: -.02, rx: -.22 }); if (st === 'long' || st === 'bob') b.box(.34, .24, .12, 0, .74, -.14, hair); b.cyl(.13, .16, .07, 0, .74, 0, acc, 8); b.add(new T.SphereGeometry(.02, 4, 3), '#1c1614', { x: -.07, y: .95, z: .2 }); b.add(new T.SphereGeometry(.02, 4, 3), '#1c1614', { x: .07, y: .95, z: .2 }); return b; };
const person = (suit, hair, acc, st, hat) => () => { if (DET.lo) { const b = crowd(suit, hair, acc, st); if (hat) hat(b); const g = b.done(); g.scale(1.22, 1.45, 1.22); g.computeBoundingBox(); g.computeBoundingSphere(); return g; } const k = { suit, hair, acc, style: st }, g0 = kidGeo(k, { wave: false }); const b = new B(); const P = g0.attributes, n = P.position.count; for (let i = 0; i < n; i++) { b.p.push(P.position.getX(i), P.position.getY(i), P.position.getZ(i)); b.n.push(P.normal.getX(i), P.normal.getY(i), P.normal.getZ(i)); b.c.push(P.color.getX(i), P.color.getY(i), P.color.getZ(i)); b.w.push(P.aW.getX(i)); } if (hat) hat(b); const g = b.done(); g.scale(1.22, 1.45, 1.22); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
D('santa', '산타 아저씨', person('#d9303e', '#f6f2ee', '#ffffff', 'neat', b => { b.add(new T.ConeGeometry(.2, .36, 12), '#d9303e', { y: 1.3, z: -.04, rx: -.25 }); b.tor(.2, .04, 0, 1.13, 0, '#ffffff', { rx: PI / 2 }); b.sph(.05, 0, 1.46, -.1, '#ffffff'); b.sph(.13, 0, .86, .12, '#ffffff', { sy: 1.1, sz: .7 }); }), { move: 1 });
D('cop', '경찰 아저씨', person('#26345e', '#1a1614', '#e8d44a', 'neat', b => { b.cyl(.23, .21, .1, 0, 1.13, 0, '#1d2747', 16); b.cyl(.15, .17, .02, 0, 1.12, .17, '#10172e', 12); b.sph(.03, 0, 1.18, .215, '#ffd34d', { sz: .4 }); }), { move: 1 });
D('worker', '안전모 아저씨', person('#f0862c', '#2a1d15', '#e9ef62', 'neat', b => { b.add(new T.SphereGeometry(.245, 16, 8, 0, PI * 2, 0, PI / 2), '#ffd02e', { y: 1.0 }); b.cyl(.28, .28, .02, 0, 1.0, .03, '#ffd02e', 16); }), { move: 1 });
D('student', '교복 형', person('#30384f', '#17120f', '#9c3b46', 'boy', b => { b.rbox(.28, .34, .14, 0, .42, -.22, '#3f6fb0', .05); }), { move: 1 });
D('lady', '장바구니 이모', person('#e9dfd2', '#4a2c1c', '#c94f6d', 'long', b => { b.rbox(.16, .2, .1, .33, .2, .05, '#6fae6a', .02); }), { move: 1 });
D('office', '회사원', person('#3b4152', '#1c1613', '#4a78c8', 'neat', b => { b.rbox(.22, .17, .07, .33, .2, .03, '#5a3b28', .02); }), { move: 1 });
D('pole', '전봇대', mk(b => { b.cyl(.13, .19, 8.4, 0, 0, 0, '#8f8f99', 10); b.cyl(.2, .2, 1.3, 0, .5, 0, '#e0c33a', 10); b.box(1.7, .1, .1, 0, 7.5, 0, '#6d7380'); b.box(1.3, .1, .1, 0, 6.9, 0, '#6d7380'); b.cyl(.24, .24, .75, .42, 5.6, 0, '#7c8392', 12); for (const x of [-.75, -.25, .25, .75]) b.cyl(.04, .05, .16, x, 7.6, 0, '#e9eef5', 7); b.box(.35, .5, .22, -.2, 3.1, .12, '#9aa2b0'); b.box(.03, .9, .55, .17, 2.2, .1, '#e8453c'); }), { s: 2.5, col: .3 });
D('moto', '배달 오토바이', mk(b => { for (const z of [-.62, .62]) b.rod(.28, .14, 0, .28, z, '#23252b', 'x', 16); b.rbox(.34, .36, 1.1, 0, .35, 0, '#2fbf8f', .12); b.rbox(.3, .12, .6, 0, .72, -.1, '#23252b', .05); b.rbox(.55, .55, .5, 0, .85, -.65, '#ffb03a', .06); b.cyl(.03, .03, .6, 0, .55, .5, '#9aa6b5', 6); b.rod(.022, .66, 0, 1.1, .45, '#23252b', 'x', 6); b.sph(.1, 0, .9, .58, '#fff6d8', { w: 2 }); }));
D('car1', '자동차', car('#f2f4f7'), {}); D('car2', '빨간 자동차', car('#d8343f')); D('car3', '파란 자동차', car('#2f6fd6')); D('car4', '까만 자동차', car('#2c3038'));
D('taxi', '택시', car('#f2a33a', '#fff3b0')); D('police', '경찰차', car('#eef3fb', '#3b6bff'));
D('truck', '이삿짐 트럭', truck); D('food', '붕어빵 트럭', foodtruck);
D('bus1', '시내버스', bus('#2f8f5b', '#ffffff')); D('bus2', '마을버스', bus('#3b7ddd', '#ffe14d')); D('sbus', '노란 통학버스', bus('#ffc928', '#2c3038'));
D('pine', '소나무', pine()); D('pine2', '전나무', pine('#45706a', '#527f70', .78)); D('tree', '눈꽃나무', bare); D('xmas', '크리스마스트리', xmas);
D('train', '전철', train, { name: 1 });
// 건물
D('villa', '빌라', villa, { bld: 1, unit: 1, proc: 1 }); D('shop', '상가', shop, { bld: 1, unit: 1 }); D('apt', '아파트', apt1, { bld: 1, unit: 1, proc: 1 }); D('apt2', '고층 아파트', apt2, { bld: 1, unit: 1, proc: 1 }); D('tower', '빌딩', tower1, { bld: 1, unit: 1, proc: 1 }); D('tower2', '계단식 빌딩', tower2, { bld: 1, unit: 1, proc: 1 }); D('tower3', '첨탑 빌딩', tower3, { bld: 1, unit: 1, proc: 1 }); D('mart', '큰 건물', shop, { bld: 1, unit: 1 }); D('school', '학교', apt, { bld: 1, unit: 1 });
// 명소
const L = (id, n, f) => D(id, n, f, { land: 1, bld: 1, star: 1 });
L('songnae', '송내역', station); L('jungdong', '중동역', station); L('bucheonst', '부천역', station); L('cityhall', '부천시청', cityhall); L('dept', '현대백화점', dept); L('hospital', '순천향대 부천병원', hospital); L('supia', '호수식물원 수피아', greenhouse); L('water', '웅진플레이도시', waterpark); L('pav', '팔각정', pavilion); L('mount', '성주산', mountain);
// ───── 넓은 인천·부천 ─────
const rs_ = s => { let a = s; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const block = mk(b => { const r = rs_(77); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const w = .2 + r() * .08, d = .2 + r() * .07, h = .6 + r() * .55, x = (i - 1) * .33 + (r() - .5) * .04, z = (j - 1) * .33 + (r() - .5) * .04; b.box(w, h, d, x, 0, z, ['#ffffff', '#e9c9b4', '#d8d4dc', '#d9a78c', '#f2e6d4'][Math.floor(r() * 5)], { w: 1 }); if (!DET.lo) { b.box(w * .94, .02, d * .94, x, h, z, '#ffffff', { w: 21 }); b.box(.05, .16, .05, x + w * .2, h, z, '#b9a79c'); } } });
const danji = mk(b => { for (const [x, z, w, d, h] of [[-.25, -.36, .44, .13, 1], [.27, -.33, .4, .13, .88], [-.27, .02, .4, .13, .92], [.25, .04, .44, .13, 1.06], [-.22, .38, .42, .13, .85], [.28, .4, .36, .13, .97]]) { b.box(w, h, d, x, 0, z, '#ffffff', { w: 1 }); if (!DET.lo) { b.box(w * .97, .012, d * .9, x, h, z, '#ffffff', { w: 21 }); b.box(.06, .06, .07, x, h, z, '#cfc7bd'); } } });
const factory = mk(b => { b.box(.62, .7, .86, -.17, 0, 0, '#d5dbe6'); for (let i = 0; i < 4; i++) b.box(.62, .22, .1, -.17, .7, -.32 + i * .21, '#9fb3cf'); b.box(.3, .5, .5, .32, 0, -.2, '#c9b7a8'); b.box(.28, .04, .48, .32, .5, -.2, '#ffffff', { w: 21 }); for (const [x, z, h] of [[.28, .26, 2.3], [.42, .32, 1.9]]) { b.cyl(.024, .034, h, x, 0, z, '#f0ece6', 10); b.cyl(.0265, .0265, .22, x, h * .84, z, '#e0483c', 10); } for (let i = 0; i < 3; i++) b.cyl(.055, .055, .45, .2 + i * .125, 0, .1, '#e7ebf2', 12); b.box(.01, .12, .7, .145, .3, 0, '#ffd98a', { w: 2 }); });
const forest = mk(b => { const r = rs_(31); for (let i = 0; i < 16; i += DET.lo ? 2 : 1) { const a = i * 2.4, q = 8 + 15 * Math.sqrt(i), k = .8 + r() * .7; b.add(new T.ConeGeometry(DET.lo ? 10 * k : 8 * k, 24 * k, DET.lo ? 4 : 7, 1), i % 3 ? '#3f6b52' : '#55805c', { x: Math.cos(a) * q, z: Math.sin(a) * q, y: 14 * k }); } });
const hill = mk(b => { const g = new T.ConeGeometry(1, 1, 40, 14, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .5, z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .13 * Math.sin(a * 3 + 2) + .08 * Math.sin(a * 5 + y * 5) + .04 * Math.sin(a * 11 + y * 13); p.setXYZ(i, x * k, Math.pow(y, 1.15) * (1 + .08 * Math.sin(a * 4 + y * 8) * (1 - y)), z * k); } g.computeVertexNormals(); b.add(g, '#9db8a8', {}); for (let i = 0; i < 90; i++) { const a = i * 2.399, f = .22 + .7 * ((i * .618) % 1), y = Math.pow(1 - f, 1.15), s = .035 + .02 * ((i * .37) % 1); b.add(new T.ConeGeometry(s, s * 2.6, 5, 1), i % 2 ? '#456f57' : '#5a8463', { x: Math.cos(a) * f, z: Math.sin(a) * f, y: y * .96 + s }); } });
const ship = mk(b => { b.box(26, 13, 130, 0, 0, 0, '#b8433c'); b.add(new T.ConeGeometry(18.4, 26, 4, 1), '#b8433c', { z: 76, y: 6.5, rx: PI / 2, ry: 0 }); b.box(27, 2, 132, 0, 13, 0, '#39435c'); const C = ['#3f7fd0', '#e0a93a', '#4b9a6a', '#d5573f', '#e9ecf2', '#7a5fb8']; let k = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) b.box(11.6, 8 + ((k * 7) % 3) * 4, 12.4, j ? 6.2 : -6.2, 15, -28 + i * 13.4, C[k++ % 6]); b.box(22, 24, 13, 0, 15, -51, '#f4f6fa'); b.box(23, 2.4, 13.6, 0, 32, -51, '#ffe2a0', { w: 2 }); b.cyl(2.6, 3, 10, 0, 39, -54, '#e0483c', 10); });
const plane = mk(b => { b.cyl(3, 3, 48, 0, 0, 0, '#f6f8fc', 16, { rx: PI / 2, y: 6, z: 0 }); b.sph(3, 0, 6, 24, '#f6f8fc', { sz: 1.9 }); b.add(new T.ConeGeometry(3, 13, 16), '#f6f8fc', { y: 6.6, z: -30, rx: -PI / 2 }); for (const s of [-1, 1]) { b.box(26, .7, 8, s * 14, 5, -2, '#dfe5ef', { ry: s * .42 }); b.cyl(1.7, 1.5, 6, 0, 0, 0, '#3f6fc0', 12, { rx: PI / 2, x: s * 10, y: 3, z: 3 }); b.box(9, .5, 4, s * 5, 7.5, -31, '#dfe5ef', { ry: s * .4 }); b.box(.3, .9, 38, s * 2.95, 6.6, 0, '#ffe2a0', { w: 2 }); } b.box(.8, 11, 7, 0, 8, -31, '#3f8fd8'); for (const [x, z] of [[0, 18], [-3, -4], [3, -4]]) b.cyl(.7, .7, 3, x, 0, z, '#3a3f4c', 8); });
const vinyl = mk(b => { for (let i = 0; i < 5; i++) { const g = new T.CylinderGeometry(4.2, 4.2, 54, 10, 1, false, 0, PI); g.rotateZ(PI / 2).rotateY(PI / 2); b.add(g, '#eaf1f6', { x: (i - 2) * 10.5 }); b.add(new T.CylinderGeometry(4.2, 4.2, 54, 10, 1, false, -PI / 2, PI).rotateX(-PI / 2), '#eaf1f6', { x: (i - 2) * 10.5 }); } b.box(9, 5, 7, 22, 0, 34, '#c98b6b'); });
const brseg = mk(b => { b.box(22, 2.4, 100, 0, 13, 0, '#c9ced9'); for (const s of [-1, 1]) b.box(.5, 1.3, 100, s * 10.6, 15.4, 0, '#eef1f7'); b.box(.4, .1, 100, 0, 15.45, 0, '#ffd24a'); for (const z of [-25, 25]) { b.cyl(1.9, 2.1, 13, -6, 0, z, '#aab1c0', 10); b.cyl(1.9, 2.1, 13, 6, 0, z, '#aab1c0', 10); b.box(18, 1.6, 3.4, 0, 11.6, z, '#aab1c0'); } for (const z of [-34, 0, 34]) { b.cyl(.2, .25, 9, 10, 15, z, '#8790a2', 6); b.sph(.7, 9, 24, z, '#ffe2a0', { w: 2 }); } });
const crane = mk(b => { for (const x of [-9, 9]) for (const z of [-8, 8]) b.box(1.8, 42, 1.8, x, 0, z, '#3f7fd0'); b.box(21, 2, 2, 0, 24, -8, '#3f7fd0'); b.box(21, 2, 2, 0, 24, 8, '#3f7fd0'); b.box(6, 3, 96, 0, 42, 14, '#e0483c'); b.box(1.6, 26, 1.6, 0, 44, -6, '#3f7fd0'); b.box(9, 6, 12, 0, 45, -18, '#f4f6fa'); b.box(7, 3, 13, 0, 22, 40, '#e0a93a'); b.box(.4, 17, .4, 0, 25, 40, '#39435c'); });
const sky3 = mk(b => { b.box(.9, .62, .9, 0, 0, 0, '#9fc4e8', { w: 1 }); b.box(.78, .26, .78, 0, .62, 0, '#9fc4e8', { w: 1 }); b.box(.6, .12, .6, 0, .88, 0, '#9fc4e8', { w: 1 }); b.box(.62, .008, .62, 0, 1, 0, '#e8eef8'); b.cyl(.008, .03, .14, 0, 1, 0, '#e8eef8', 8); b.sph(.02, 0, 1.15, 0, '#ff4a3c', { sy: .2, w: 2 }); });
const terminal = mk(b => { const g = new T.CylinderGeometry(70, 70, 420, 24, 1, false, -PI / 2, PI).rotateZ(PI / 2).rotateY(0); g.scale(1, .55, 1); b.add(new T.SphereGeometry(1, 32, 10, 0, PI * 2, 0, PI / 2), '#e9eef6', { sx: 210, sy: 46, sz: 70 }); b.box(400, 20, 120, 0, 0, 0, '#bcd6ee'); b.box(404, 5, 126, 0, 8, 0, '#ffe2a0', { w: 2 }); for (const s of [-1, 1]) { b.box(60, 18, 190, s * 170, 0, 90, '#dfe5ef'); b.box(62, 4, 192, s * 170, 8, 90, '#ffe2a0', { w: 2 }); } for (let i = -3; i < 4; i++) b.box(3, 60 - Math.abs(i) * 5, 130, i * 52, 0, 0, '#f6f8fc'); b.cyl(7, 10, 84, 0, 0, 120, '#f6f8fc', 14); b.cyl(17, 12, 14, 0, 84, 120, '#9fc4e8', 16); b.cyl(14, 17, 4, 0, 98, 120, '#f6f8fc', 16); });
const cable = (col, H_, L_) => mk(b => { b.box(30, 4, L_ * 2, 0, 42, 0, '#dfe4ee'); for (const s of [-1, 1]) b.box(1, 2, L_ * 2, s * 14.4, 46, 0, '#f6f8fc'); for (const z of [-L_ / 2, L_ / 2]) { for (const s of [-1, 1]) { b.add(new T.BoxGeometry(7, H_, 9), col, { x: s * 14, y: H_ / 2, z, rz: s * .085 }); } b.box(36, 7, 8, 0, 34, z, col); b.box(20, 7, 8, 0, H_ * .8, z, col); b.sph(4, 0, H_ + 3, z, '#ff4a3c', { w: 2 }); for (const s of [-1, 1]) for (let i = 1; i < 11; i++) for (const q of [-1, 1]) { const dz = i * L_ / 21, y0 = 45, y1 = H_ * (.62 + i * .034), len = Math.hypot(dz, y1 - y0); b.add(new T.BoxGeometry(.9, len, .9), '#f6f8fc', { x: s * 12, y: (y0 + y1) / 2, z: z + q * dz / 2, rx: -q * Math.atan2(dz, y1 - y0) }); } } });
const stadium = mk(b => { const g = new T.CylinderGeometry(1, .84, 1, 48, 1, true); b.add(g, '#dfe5ef', { sx: 120, sy: 34, sz: 100, y: 17 }); b.add(new T.CylinderGeometry(.97, .62, 1, 48, 1, true), '#4f8fd0', { sx: 120, sy: 30, sz: 100, y: 19 }); b.add(new T.RingGeometry(.7, 1.04, 48, 1).rotateX(-PI / 2), '#f6f8fc', { sx: 120, sz: 100, y: 38 }); b.cyl(1, 1, 1, 0, 0, 0, '#7fc07a', 40, { sx: 78, sz: 62, y: 3 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.cyl(1.4, 2, 62, Math.cos(a) * 122, 0, Math.sin(a) * 102, '#f6f8fc', 8); b.sph(4, Math.cos(a) * 118, 62, Math.sin(a) * 98, '#fff1c8', { w: 2 }); } });
const wheel = mk(b => { b.add(new T.TorusGeometry(44, 1.5, 8, 48), '#ff7aa8', { y: 54 }); b.add(new T.TorusGeometry(30, .8, 6, 40), '#ffd24a', { y: 54 }); const C = ['#ff5d5d', '#ffb13d', '#ffe14d', '#5fc77a', '#4aa8f0', '#9a7bea']; for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; b.add(new T.BoxGeometry(.8, 44, .8), '#f6f8fc', { x: Math.cos(a) * 22, y: 54 + Math.sin(a) * 22, rz: a - PI / 2 }); b.sph(4.2, Math.cos(a) * 46, 52 + Math.sin(a) * 46, 0, C[i % 6], { w: 3 }); } for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(new T.BoxGeometry(3, 62, 3), '#e9eef6', { x: q * 15, y: 28, z: s * 7, rz: q * .5 }); });
const U1 = (id, n, f) => D(id, n, f, { bld: 1, unit: 1, proc: 1 });
U1('town', '옆 동네', block); U1('danji', '아파트 단지', danji); U1('factory', '공장', factory); U1('sky3', '초고층 빌딩', sky3); D('forest', '숲', forest, { s: 46 }); D('hill', '동네 산', hill, { unit: 1, hill: 1 });
D('ship', '화물선', ship, { s: 62 }); D('plane', '비행기', plane, { s: 27 }); D('vinyl', '비닐하우스', vinyl, { s: 21 }); D('brseg', '바다 다리', brseg, { s: 36 }); D('crane', '항구 크레인', crane, { s: 40 });
L('airport1', '인천공항 1터미널', terminal); L('airport2', '인천공항 2터미널', terminal); L('gimpo', '김포공항', terminal); L('inbridge', '인천대교', cable('#e9eef8', 230, 760)); L('yjbridge', '영종대교', cable('#7fa8dc', 120, 560)); L('stadium', '인천문학경기장', stadium); L('wheel', '월미도 대관람차', wheel);
for (const [id, n] of [['gyeyang', '계양산'], ['munhak', '문학산'], ['sorae', '소래산'], ['manwol', '만월산'], ['wonmi', '원미산'], ['horyong', '호룡곡산']]) D(id, n, hill, { unit: 1, hill: 1, land: 1, star: 1 });
D('moon', '달', moon, { land: 1, star: 1, glow: 1 });
for (const k of KIDS) D('k_' + k.id, k.n, () => kidGeo(k), { kid: 1, star: 1, move: 2 });
D('k_teacher', '선생님', () => { const g = kidGeo(TEACHER); g.scale(1.3, 1.4, 1.3); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }, { kid: 1, star: 1, move: 2 });

// ───── 먹으면 힘이 생기는 아이템 ─────
export const POWER = [
  { id: 'mag', n: '자석', d: '쇠붙이가 끌려와요!', t: 10, c: '#ff4d5e', f: mk(b => { b.tor(.3, .11, 0, .62, 0, '#ff3b4e', { arc: PI, a: 12, b: 26, w: 9 }); for (const s of [-1, 1]) { b.cyl(.11, .11, .24, s * .3, .38, 0, '#ff3b4e', 16, { w: 9 }); b.cyl(.112, .112, .17, s * .3, .21, 0, '#e9eef5', 16, { w: 11 }); } }) },
  { id: 'bin', n: '쓰레기통', d: '쓰레기가 모여들어요!', t: 12, c: '#4fdc8a', f: mk(b => { b.cyl(.34, .26, .72, 0, 0, 0, '#2fbf74', 22); for (let i = 0; i < 9; i++) b.box(.035, .6, .02, Math.cos(i * .698) * .3, .05, Math.sin(i * .698) * .3, '#239a5c', { ry: -i * .698 + PI / 2 }); b.cyl(.37, .37, .08, 0, .7, 0, '#f4fff8', 22); b.sph(.14, .1, .84, 0, '#fff6d8'); b.rod(.06, .26, -.12, .86, .05, '#ff5f6d', 'y', 12); b.add(new T.TorusGeometry(.1, .03, 6, 14, PI * .8), '#ffd93b', { y: .86, x: .02, z: -.16 }); }) },
  { id: 'fast', n: '로켓 썰매', d: '눈 미는 속도가 빨라져요!', t: 10, c: '#ffb52e', f: mk(b => { b.add(new T.CapsuleGeometry(.17, .5, 6, 18), '#ffffff', { y: .5, rx: PI / 2 }); b.add(new T.ConeGeometry(.17, .3, 18), '#ff4d5e', { y: .5, z: .55, rx: PI / 2 }); b.tor(.172, .03, 0, .5, .12, '#3b8bff', { a: 8, b: 20 }); for (const s of [-1, 1]) { b.rbox(.05, .05, 1.05, s * .22, .06, 0, '#3b8bff', .02); b.cyl(.02, .02, .3, s * .2, .1, .2, '#dfe5ec', 8); b.cyl(.02, .02, .3, s * .2, .1, -.25, '#dfe5ec', 8); b.rbox(.22, .03, .24, s * .24, .48, -.34, '#ff4d5e', .012); } b.add(new T.ConeGeometry(.13, .4, 12), '#ffb52e', { y: .5, z: -.62, rx: -PI / 2, w: 2 }); }) },
  { id: 'snow', n: '눈구름', d: '눈이 쑥쑥 붙어요!', t: 10, c: '#8fd0ff', f: mk(b => { for (const [x, y, r] of [[0, .62, .26], [-.27, .54, .19], [.28, .55, .2], [.1, .74, .18], [-.12, .72, .17]]) b.sph(r, x, y, 0, '#f4f9ff', { a: 18, b: 12 }); for (let i = 0; i < 6; i++) b.sph(.045, -.25 + (i % 3) * .25, .28 - (i / 3 | 0) * .17, (i % 2 - .5) * .1, '#bfe4ff', { a: 8, b: 6, w: 2 }); }) },
  { id: 'time', n: '시계', d: '시간이 10초 늘었어요!', t: 0, c: '#c9a2ff', f: mk(b => { b.rod(.36, .16, 0, .5, 0, '#8f6bff', 'z', 30); b.rod(.3, .17, 0, .5, 0, '#fffdf4', 'z', 30); b.box(.03, .2, .02, 0, .5, .09, '#2c3038'); b.box(.15, .03, .02, .06, .485, .09, '#ff4d5e'); for (const s of [-1, 1]) { b.sph(.1, s * .22, .86, 0, '#ffd23f'); b.cyl(.025, .035, .14, s * .2, .06, 0, '#ffd23f', 8); } }) },
  { id: 'call', n: '호루라기', d: '친구들이 달려와요!', t: 8, c: '#ffe14d', f: mk(b => { b.rod(.24, .26, 0, .45, 0, '#ffd23f', 'z', 24, { w: 9 }); b.rbox(.42, .17, .22, .3, .5, 0, '#ffd23f', .04, { w: 9 }); b.rod(.1, .27, 0, .45, 0, '#5a4210', 'z', 14); b.tor(.08, .02, -.28, .5, 0, '#dfe5ec', { ry: PI / 2 }); }) },
];
