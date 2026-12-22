import { Group, MAT, Mesh, stroke, type V } from "./geo.ts";
import { DUSK, INK, MADDER, IRON, OCHRE, PAPER, RUST, SEA, SLATE, SOOT, WOOD, type Rgb } from "./palette.ts";
const mul = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
const mixC = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const S = MAT.SET;
class Scene {
  constructor(public m: Mesh, public r: () => number) {}
  box(x: number, y: number, w: number, h: number, c: Rgb, k = 0, line = 2) { const m = this.m; if (line) m.rect(x - line, y - line, w + line * 2, h + line * 2, INK, S, -2); m.rect(x, y, w, h, c, S, k); }
  shape(p: V[], c: Rgb, k = 0, line = 2) { const m = this.m; m.poly(p, c, S, k); if (line) for (let i = 0; i < p.length; i++) stroke(m, [p[i], p[(i + 1) % p.length]], [line * 0.6, line], INK, S, 1); }
  line(p: V[], w: number, c: Rgb = INK, k = -2, seg = 3) { stroke(this.m, p, p.map(() => w), c, S, seg); const n = this.m.n; void n; void k; }
  arch(x: number, y: number, w: number, h: number): V[] { const p: V[] = [[x, y], [x + w, y]]; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; p.push([x + w / 2 + (Math.cos(a) * w) / 2, y + h - w / 2 + (Math.sin(a) * w) / 2]); } return p; }
  crate(x: number, y: number, s: number, c: Rgb) { this.box(x, y, s, s * 0.86, c, 0.02, 2.2); const h = s * 0.86; for (const q of [0.33, 0.66]) this.line([[x, y + h * q], [x + s, y + h * q]], 0.9); this.box(x + s * 0.05, y, s * 0.12, h, mul(c, 0.86), -0.06, 1); this.box(x + s * 0.83, y, s * 0.12, h, mul(c, 0.86), -0.06, 1); this.line([[x + s * 0.17, y + 3], [x + s * 0.83, y + h - 3]], 2.4); }
  barrel(x: number, y: number, w: number, h: number, c: Rgb) { const p: V[] = [[x, y], [x + w, y], [x + w * 1.1, y + h * 0.5], [x + w, y + h], [x, y + h], [x - w * 0.1, y + h * 0.5]]; this.shape(p, c, 0, 2.2); for (const q of [0.16, 0.8]) this.line([[x - w * 0.04, y + h * q], [x + w * 1.04, y + h * q]], 2.4); for (const q of [0.3, 0.5, 0.7]) this.line([[x + w * q, y + 3], [x + w * q, y + h - 3]], 0.7); }
  floor(c: Rgb, seam: number, back = 34) {
    const m = this.m; m.depth = 1; for (let x = -500; x < 2300; x += 140) m.rect(x, -170, 140, 170 + back, c, MAT.FLOOR, 0);
    for (let x = -700; x < 2500; x += seam) this.m.quad([x, back], [x + 1.6, back], [850 + (x - 850) * 1.28 + 3, -170], [850 + (x - 850) * 1.28, -170], INK, MAT.LINE);
    for (const y of [back, -58, -112]) m.rect(-600, y - 1.2, 3000, y === back ? 3.4 : 1.4, INK, MAT.LINE);
  }
  rail(y: number, c: Rgb) { const m = this.m; m.depth = 1; m.rect(-400, y - 2, 2500, 26, INK, S, -2); m.rect(-400, y + 1, 2500, 20, c, S, -0.1); for (let x = -400; x < 2100; x += 46) m.rect(x, y + 9, 3.4, 3.4, INK, S, -2); m.rect(-400, y + 5, 2500, 1.6, INK, S, -2); }
}
const warehouse = (m: Mesh) => {
  const s = new Scene(m, rnd(7)), wall = mixC(SLATE, PAPER, 0.28);
  m.depth = 0.35; m.rect(-900, 0, 3600, 800, mixC(SEA, PAPER, 0.42), MAT.SKY, -0.04);
  for (let i = 0; i < 26; i++) { const y = 40 + i * 5.5, x = s.r() * 1700; m.rect(x, y, 90 + s.r() * 260, 1.6, PAPER, S, 0.3); }
  s.shape([[180, 100], [560, 100], [600, 168], [470, 158], [462, 190], [300, 190], [296, 160], [150, 172]], RUST, -0.05); for (const x of [340, 430]) { m.rect(x, 190, 26, 74, SOOT, S, -0.1); s.line([[x - 60, 190], [x + 12, 330], [x + 90, 170]], 1.2); }
  s.shape([[980, 110], [1420, 110], [1470, 176], [940, 170]], mul(SEA, 0.8), -0.05); for (const x of [1050, 1180, 1310]) { m.rect(x, 172, 5, 190, SOOT, S, -0.3); s.line([[x - 60, 200], [x + 3, 350], [x + 66, 200]], 1.1); s.shape([[x - 46, 220], [x + 46, 220], [x + 34, 320], [x - 34, 320]], PAPER, -0.12, 1.2); }
  for (let x = -300; x < 2200; x += 210) { const h = 210 + s.r() * 110; m.rect(x, 170, 4, h, SOOT, S, -0.3); }
  m.depth = 0.62; const W = 236, wins: number[] = []; for (let x = -640; x < 2500; x += 330) wins.push(x);
  for (const x of wins) { m.rect(x + W, 20, 330 - W, 600, wall, S, 0); const a = s.arch(x, 116, W, 380);
    for (let i = 2; i < a.length - 1; i++) m.quad(a[i], a[i + 1], [a[i + 1][0], 620], [a[i][0], 620], wall, S, 0);
    m.rect(x, 20, W, 96, mul(wall, 0.92), S, -0.04);
    for (let i = 1; i < a.length; i++) stroke(m, [a[i], a[(i + 1) % a.length]], [4.4, 4.4], INK, S, 1);
    for (const q of [0.33, 0.66]) m.rect(x + W * q - 2.4, 116, 4.8, 372, SOOT, S, -0.5); for (const y of [210, 300]) m.rect(x, y, W, 4.4, SOOT, S, -0.5);
    m.rect(x - 12, 104, W + 24, 13, mul(wall, 1.14), S, 0.08); m.rect(x - 12, 101, W + 24, 3, INK, S, -2);
    for (let b = 0; b < 26; b++) { const bx = x + W + 6 + s.r() * 70, by = 60 + s.r() * 500; m.rect(bx, by, 14 + s.r() * 12, 2, INK, S, -2); if (s.r() > 0.5) m.rect(bx, by, 2, 8, INK, S, -2); }
    for (let b = 0; b < 8; b++) m.rect(x + s.r() * W, 34 + s.r() * 60, 20, 2, INK, S, -2); }
  m.depth = 0.8; for (let x = -420; x < 2300; x += 520) { s.box(x, 20, 34, 560, IRON, -0.12, 2.6); m.rect(x + 9, 20, 3, 560, INK, S, -2); m.rect(x + 23, 20, 3, 560, INK, S, -2); for (let y = 40; y < 560; y += 30) { m.rect(x + 3, y, 3.4, 3.4, INK, S, -2); m.rect(x + 28, y, 3.4, 3.4, INK, S, -2); } s.shape([[x - 46, 580], [x + 80, 580], [x + 36, 500], [x - 2, 500]], IRON, -0.12); }
  m.depth = 0.9; m.rect(-800, 26, 3400, 12, SOOT, S, -0.4);
  for (const [x, w] of [[-60, 92], [36, 78], [1500, 96], [1602, 84], [1690, 90]] as const) s.crate(x, 34, w, mixC(WOOD, OCHRE, s.r() * 0.5)); s.crate(-20, 114, 80, OCHRE); s.crate(1556, 118, 82, mixC(WOOD, RUST, 0.3)); s.crate(1572, 190, 64, OCHRE);
  s.barrel(300, 34, 50, 68, mixC(WOOD, RUST, 0.45)); s.barrel(362, 34, 48, 64, WOOD); s.barrel(1296, 34, 52, 70, mixC(WOOD, SEA, 0.35));
  for (let i = 0; i < 5; i++) { s.shape([[1390 - i * 1, 36 + i * 9], [1462 + i, 36 + i * 9], [1458, 46 + i * 9], [1394, 46 + i * 9]], mixC(OCHRE, PAPER, 0.35), 0, 1.7); }
  s.line([[820, 34], [828, 96], [826, 98]], 5); s.shape([[806, 34], [846, 34], [838, 50], [842, 84], [848, 96], [804, 96], [810, 84], [814, 50]], SOOT, 0.12);
  s.floor(mixC(OCHRE, PAPER, 0.62), 118);
  s.rail(486, RUST);
};
const boiler = (m: Mesh) => {
  const s = new Scene(m, rnd(23)), wall = mixC(RUST, SLATE, 0.62);
  m.depth = 0.5; m.rect(-900, 0, 3600, 800, mixC(wall, PAPER, 0.18), S, -0.06);
  for (let y = 60; y < 640; y += 26) for (let x = -700 + ((y / 26) % 2) * 34; x < 2400; x += 68) if (s.r() > 0.62) { m.rect(x, y, 56, 1.8, INK, S, -2); m.rect(x, y, 1.8, 18, INK, S, -2); }
  m.depth = 0.7; for (let i = 0; i < 6; i++) { const x = -420 + i * 440, c = mixC(IRON, i % 2 ? RUST : SLATE, 0.35), p: V[] = []; for (let a = 0; a < 26; a++) p.push([x + 150 + Math.cos((a / 26) * 6.2832) * 150, 214 + Math.sin((a / 26) * 6.2832) * 178]); s.shape(p, c, 0, 4.5);
    for (const r of [118, 128]) { const q: V[] = []; for (let a = 0; a <= 26; a++) q.push([x + 150 + Math.cos((a / 26) * 6.2832) * r, 214 + Math.sin((a / 26) * 6.2832) * r * 1.18]); s.line(q, 1.5, INK, -2, 1); }
    for (let a = 0; a < 18; a++) m.rect(x + 147 + Math.cos((a / 18) * 6.2832) * 136, 211 + Math.sin((a / 18) * 6.2832) * 162, 6, 6, INK, S, -2);
    s.box(x + 96, 70, 108, 74, SOOT, -0.2, 3); for (let g = 0; g < 6; g++) m.rect(x + 104 + g * 16.5, 78, 8, 58, OCHRE, S, 0.5); s.box(x + 116, 258, 68, 68, PAPER, 0, 3); s.line([[x + 150, 292], [x + 150 + (i % 2 ? 20 : -16), 314]], 3); for (let g = 0; g < 7; g++) { const a = 0.4 + g * 0.39; m.rect(x + 149 + Math.cos(a) * 27, 291 + Math.sin(a) * 27, 3, 3, INK, S, -2); }
    s.box(x + 132, 388, 36, 260, c, -0.05, 3); s.box(x + 122, 440, 56, 14, IRON, 0, 2); s.box(x + 122, 540, 56, 14, IRON, 0, 2); }
  m.depth = 0.84; for (const y of [430, 470]) { s.box(-700, y, 3300, 17, mixC(IRON, OCHRE, y === 470 ? 0.4 : 0), 0, 2.4); for (let x = -640; x < 2500; x += 230) s.box(x, y - 4, 22, 25, IRON, -0.1, 2); }
  for (const x of [120, 980, 1610]) { s.line([[x, 430], [x, 330], [x, 320]], 7); const p: V[] = []; for (let a = 0; a < 16; a++) p.push([x + Math.cos((a / 16) * 6.2832) * 30, 306 + Math.sin((a / 16) * 6.2832) * 30]); s.shape(p, RUST, 0, 3); s.line([[x - 28, 306], [x + 28, 306]], 3); s.line([[x, 278], [x, 334]], 3); }
  m.depth = 0.93; for (const [x, w, h] of [[-120, 420, 96], [1370, 460, 110], [560, 200, 46]] as const) { const p: V[] = [[x, 30]]; for (let i = 0; i <= 14; i++) p.push([x + (w * i) / 14, 32 + Math.sin((i / 14) * Math.PI) * h * (0.82 + s.r() * 0.3)]); s.shape(p, SOOT, 0.1, 2.4); for (let i = 0; i < 26; i++) { const q = 0.15 + s.r() * 0.7, y = 36 + s.r() * h * 0.62 * Math.sin(q * Math.PI), z = 5 + s.r() * 9; m.tri([x + w * q, y], [x + w * q + z, y + 3], [x + w * q + z * 0.4, y + z], PAPER, S, -0.25); } }
  s.line([[1420, 60], [1500, 190], [1504, 196]], 5); s.floor(mixC(SLATE, PAPER, 0.5), 150); s.rail(486, OCHRE);
};
const roofs = (m: Mesh) => {
  const s = new Scene(m, rnd(41)); m.depth = 0.15; m.rect(-900, 0, 3600, 800, mixC(DUSK, PAPER, 0.18), MAT.SKY, 0);
  const moon: V[] = []; for (let a = 0; a < 30; a++) moon.push([1120 + Math.cos((a / 30) * 6.2832) * 74, 430 + Math.sin((a / 30) * 6.2832) * 74]); m.poly(moon, PAPER, S, 0.7);
  for (let i = 0; i < 9; i++) { const x = s.r() * 2000 - 100, y = 330 + s.r() * 250, w = 160 + s.r() * 260; s.shape([[x, y], [x + w * 0.3, y + 13], [x + w * 0.7, y + 8], [x + w, y - 2], [x + w * 0.6, y - 7]], PAPER, 0.1, 1.2); }
  const row = (d: number, base: number, hh: number, c: Rgb, n: number) => { m.depth = d; for (let i = 0; i < n; i++) { const w = 190 + s.r() * 120, x = -500 + (i * 3000) / n, h = base + s.r() * hh; m.rect(x, 0, w, h, c, S, -0.05); s.shape([[x - 12, h], [x + w + 12, h], [x + w * 0.66, h + 58], [x + w * 0.34, h + 58]], mixC(c, RUST, 0.4), -0.06, 2.2); for (let q = 0; q < 5; q++) s.line([[x + w * (0.12 + q * 0.19), h + 3], [x + w * (0.36 + q * 0.07), h + 54]], 0.8); const cw = 22, cx = x + w * (0.2 + s.r() * 0.5); s.box(cx, h + 26, cw, 74, mixC(RUST, SOOT, 0.3), 0, 2.2); s.box(cx - 4, h + 98, cw + 8, 8, SOOT, 0, 1.6); s.line([[cx + 10, h + 110], [cx + 26, h + 140], [cx + 12, h + 172], [cx + 40, h + 210]], 3.2, PAPER); for (let q = 0; q < 3; q++) if (s.r() > 0.3) { s.box(x + 22 + q * 56, h - 60, 24, 34, OCHRE, 0.35, 2.2); m.rect(x + 33 + q * 56, h - 60, 2, 34, INK, S, -2); } } };
  row(0.35, 90, 70, mixC(SLATE, PAPER, 0.35), 13); row(0.6, 30, 60, mixC(SEA, SLATE, 0.5), 10);
  m.depth = 0.88; for (const [x, h] of [[-10, 230], [470, 150], [1180, 170], [1640, 250]] as const) { s.box(x, 26, 78, h, mixC(RUST, WOOD, 0.4), 0, 3); for (let y = 44; y < h; y += 20) for (let q = 0; q < 3; q++) if (s.r() > 0.35) m.rect(x + 4 + q * 26 + ((y / 20) % 2) * 8, y, 18, 1.8, INK, S, -2); s.box(x - 8, 26 + h, 94, 16, SOOT, 0, 2.4); for (const q of [10, 44]) s.shape([[x + q, h + 42], [x + q + 24, h + 42], [x + q + 19, h + 74], [x + q + 5, h + 74]], RUST, 0.05, 2.2); }
  s.line([[68, 210], [270, 176], [470, 168]], 1.6); s.line([[548, 168], [860, 130], [1180, 184]], 1.6); for (const [x, y, c] of [[190, 186, PAPER], [250, 180, RUST], [680, 146, OCHRE], [750, 141, PAPER], [830, 134, SEA], [980, 146, PAPER]] as const) s.shape([[x, y], [x + 44, y - 2], [x + 40, y - 56], [x + 23, y - 50], [x + 4, y - 58]], c, 0, 1.7);
  s.floor(mixC(RUST, PAPER, 0.56), 74, 30); for (let x = -700; x < 2400; x += 74) { m.depth = 1; const p: V[] = []; for (let a = 0; a <= 6; a++) p.push([x + 37 + Math.cos((a / 6) * Math.PI) * 35, 30 - Math.sin((a / 6) * Math.PI) * 12]); s.line(p, 1.7, INK, -2, 1); } s.rail(486, SLATE);
};
const theatre = (m: Mesh) => {
  const s = new Scene(m, rnd(77)), red = mixC(RUST, SOOT, 0.12); m.depth = 0.4; m.rect(-900, 0, 3600, 800, mixC(DUSK, PAPER, 0.42), S, -0.05);
  for (let i = 0; i < 5; i++) { const x = -200 + i * 420; s.shape([[x, 30], [x + 420, 30], [x + 330, 170 + (i % 2) * 60], [x + 200, 120], [x + 90, 210 - (i % 2) * 50]], mixC(MADDER, PAPER, 0.4 + (i % 2) * 0.16), -0.04, 2.6); }
  for (let i = 0; i < 9; i++) { const x = -200 + i * 230, y = 330 + (i % 3) * 56; const p: V[] = []; for (let a = 0; a < 10; a++) { const r = a % 2 ? 8 : 20; p.push([x + Math.cos((a / 10) * 6.2832 + 0.3) * r, y + Math.sin((a / 10) * 6.2832 + 0.3) * r]); } s.line([[x, y], [x, 620]], 0.9); s.shape(p, PAPER, 0.15, 1.7); }
  m.depth = 0.72; for (let i = 0; i < 7; i++) { const x = -540 + i * 420; for (let q = 0; q < 6; q++) { const y = 610 - Math.sin((q / 5) * Math.PI) * 34, w = 70; s.shape([[x + q * w, 640], [x + (q + 1) * w, 640], [x + (q + 1) * w - 5, y - 74], [x + q * w + w / 2, y - 92], [x + q * w + 5, y - 74]], q % 2 ? red : mul(red, 0.86), 0, 2.2); } }
  for (const [x, d] of [[-80, 1], [1560, -1]] as const) { for (let q = 0; q < 6; q++) { const w = 46; s.shape([[x + q * w, 640], [x + (q + 1) * w, 640], [x + (q + 1) * w + d * 16 * Math.sin(q), 26], [x + q * w + d * 16 * Math.sin(q - 1), 26]], q % 2 ? red : mul(red, 0.82), 0, 2.6); } s.line([[x - 4, 190], [x + 140, 172], [x + 282, 192]], 7, OCHRE); }
  m.depth = 0.86; const doll = (x: number, y: number, c: Rgb) => { for (const q of [-18, 0, 18]) s.line([[x + q, y + 70], [x + q * 0.4, 640]], 0.8); const g = new Group(); g.limb([[x - 18, y + 34], [x - 26, y + 6]], [5, 4], c); g.limb([[x + 18, y + 34], [x + 27, y + 10]], [5, 4], c); g.limb([[x - 8, y], [x - 12, y - 40]], [6, 4], SOOT); g.limb([[x + 8, y], [x + 11, y - 38]], [6, 4], SOOT); g.limb([[x, y - 2], [x, y + 42]], [15, 13], c); g.limb([[x, y + 56], [x, y + 66]], [11, 12], PAPER); g.put(m, 2); m.rect(x - 6, y + 62, 3, 4, INK, S, -2); m.rect(x + 4, y + 62, 3, 4, INK, S, -2); };
  doll(420, 250, SEA); doll(1290, 280, OCHRE); doll(250, 330, RUST); s.box(600, 28, 110, 60, WOOD, 0, 2.6); s.box(1010, 28, 86, 96, mixC(WOOD, SEA, 0.4), 0, 2.6); s.line([[1010, 90], [1096, 90]], 2); s.shape([[612, 88], [698, 88], [690, 120], [620, 120]], OCHRE, 0.05, 2.4);
  s.floor(mixC(WOOD, PAPER, 0.62), 96); m.depth = 1; for (let x = -500; x < 2300; x += 150) { const p: V[] = []; for (let a = 0; a <= 8; a++) p.push([x + 40 + Math.cos((a / 8) * Math.PI) * 38, -132 + Math.sin((a / 8) * Math.PI) * 20]); s.shape(p, SOOT, 0, 0); } s.rail(486, SOOT);
};
export const STAGES = [{ name: "石炭埠頭", make: warehouse }, { name: "機関室", make: boiler }, { name: "煙突街", make: roofs }, { name: "人形座", make: theatre }];
export const makeStage = (i: number): Mesh => { const m = new Mesh(30000); m.light = [850, 420]; STAGES[i].make(m); return m; };
