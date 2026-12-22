import type { Event } from "../sim/types.ts";
type Song = { bpm: number; root: number; scale: number[]; chords: number[]; lead: string; bass: string; wood: string; drum: string; swing: number; reed: number };
const SONGS: Song[] = [
  { bpm: 132, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 0, 5, 4, 0, 0, 3, 4], lead: "0.2.4..3 .2.0.... 0.2.4.7. 6.4.3...", bass: "0..0..4. 0..0..2.", wood: "x..x.x.. x..x.xx.", drum: "X...x... X..Xx...", swing: 0.12, reed: 0.5 },
  { bpm: 148, root: 40, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 1, 0, 0, 3, 1, 0], lead: "0...1.0. 4.3.1... 0...1.4. 5.4.3.1.", bass: "0.0.0.4. 0.0.1.0.", wood: "xx.xx.x. x.xxx.x.", drum: "X.x.X.x. X.x.X.xx", swing: 0, reed: 0.7 },
  { bpm: 120, root: 50, scale: [0, 2, 4, 7, 9, 12, 14], chords: [0, 0, 3, 3, 1, 1, 4, 4], lead: "4.3.2.3. 4...2... 0.2.3.4. 5.4.3...", bass: "0...4... 0...2.4.", wood: "x.x.x.x. x.x.xx..", drum: "X....x.. X....x.x", swing: 0.2, reed: 0.35 },
  { bpm: 168, root: 43, scale: [0, 2, 3, 6, 7, 8, 11], chords: [0, 4, 0, 4, 3, 0, 4, 0], lead: "0.2.4.2. 0.2.4... 5.4.3.2. 1.2.0...", bass: "0...4... 0...4...", wood: "..x...x. ..x...xx", drum: "X....... X...x...", swing: 0, reed: 0.8 },
  { bpm: 92, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 3, 4], lead: "0....... 2...4... 3....... 2...1...", bass: "0....... 4.......", wood: "x....... ....x...", drum: "X....... ........", swing: 0.1, reed: 0.6 },
];
export class Audio {
  ctx: AudioContext | null = null; sfx!: GainNode; music!: GainNode; tone!: BiquadFilterNode; noise!: AudioBuffer; plucks = new Map<number, AudioBuffer>(); vol = { sfx: 0.8, music: 0.5 }; song = -1; private at = 0; private n = 0; private dark = 0;
  wake() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const c = new AudioContext({ latencyHint: "interactive" }); this.ctx = c; const out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.attack.value = 0.002; out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(out); this.music = c.createGain(); this.tone = c.createBiquadFilter(); this.tone.type = "lowpass"; this.tone.frequency.value = 9000; this.music.connect(this.tone); this.tone.connect(out); this.volume();
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    window.setInterval(() => this.pump(), 40); if (this.song >= 0) { this.at = c.currentTime + 0.1; this.n = 0; }
  }
  volume() { if (!this.ctx) return; this.sfx.gain.value = this.vol.sfx * 0.9; this.music.gain.value = this.vol.music * 0.55; }
  hush(on: boolean) { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
  play(i: number) { if (i === this.song) return; this.song = i; this.n = 0; if (this.ctx) this.at = this.ctx.currentTime + 0.15; }
  mood(dark: boolean) { const d = dark ? 1 : 0; if (d === this.dark || !this.ctx) return; this.dark = d; this.tone.frequency.setTargetAtTime(dark ? 320 : 9000, this.ctx.currentTime, 0.08); }
  private env(g: GainNode, t: number, v: number, a: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  private hiss(t: number, v: number, d: number, f: number, q: number, to = f, type: BiquadFilterType = "bandpass", bus = this.sfx, a = 0.001) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + a + d); this.env(g, t, v, a, d); s.connect(b); b.connect(g); g.connect(bus); s.start(t, (t * 7.3) % 0.9); s.stop(t + a + d + 0.05); }
  private thud(t: number, v: number, f: number, to: number, d: number, type: OscillatorType = "sine", bus = this.sfx, a = 0.001) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); this.env(g, t, v, a, d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + d + 0.05); }
  private wood(t: number, v: number, f: number, bus = this.sfx) { this.thud(t, v, f, f * 0.96, 0.05, "triangle", bus); this.thud(t, v * 0.5, f * 2.7, f * 2.6, 0.022, "sine", bus); this.hiss(t, v * 0.5, 0.012, 3200, 1, 2000, "bandpass", bus); }
  private bell(t: number, v: number, f: number, d: number) { for (const [k, a] of [[1, 1], [2.76, 0.55], [5.4, 0.3], [8.9, 0.14]]) if (f * k < 12000) this.thud(t, v * a, f * k, f * k * 0.998, d / Math.sqrt(k)); }
  private creak(t: number, v: number, n: number, f: number, to: number) { for (let i = 0; i < n; i++) { const q = i / n, a = t + i * 0.015 + ((i * 37) % 5) * 0.0012; this.hiss(a, v * (1 - q * 0.5), 0.011, (f + (to - f) * q) * 3, 5, (f + (to - f) * q) * 2.6); this.thud(a, v * 0.35, f + (to - f) * q, (f + (to - f) * q) * 0.9, 0.012, "sawtooth"); } }
  private pluck(t: number, v: number, midi: number, d: number) {
    const c = this.ctx!; let b = this.plucks.get(midi);
    if (!b) { const f = 440 * 2 ** ((midi - 69) / 12), sr = c.sampleRate, n = Math.floor(sr * 1.4), N = Math.round(sr / f); b = c.createBuffer(1, n, sr); const o = b.getChannelData(0), nz = this.noise.getChannelData(0); for (let i = 0; i < n; i++) o[i] = i < N ? (nz[i * 3 % nz.length] + nz[(i * 3 + 1) % nz.length]) * 0.5 : (o[i - N] * 0.52 + o[i - N - 1 < 0 ? 0 : i - N - 1] * 0.475); this.plucks.set(midi, b); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0.0001, t + d, 0.05); s.connect(g); g.connect(this.music); s.start(t); s.stop(t + d + 0.35);
  }
  private reed(t: number, v: number, midi: number, d: number) { const c = this.ctx!, f = 440 * 2 ** ((midi - 69) / 12), b = c.createBiquadFilter(), g = c.createGain(); b.type = "bandpass"; b.frequency.value = Math.min(2400, f * 3); b.Q.value = 0.8; for (const k of [0.997, 1.004]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f * k; o.connect(b); o.start(t); o.stop(t + d + 0.15); } g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.1); b.connect(g); g.connect(this.music); }
  private pump() {
    const c = this.ctx; if (!c || this.song < 0 || c.state !== "running" || this.vol.music === 0) return; const s = SONGS[this.song], step = 60 / s.bpm / 2; if (this.at < c.currentTime - 0.3) this.at = c.currentTime + 0.05;
    const pat = (p: string) => p.replaceAll(" ", ""), L = pat(s.lead), B = pat(s.bass), W = pat(s.wood), D = pat(s.drum), note = (deg: number, oct: number) => s.root + s.scale[((deg % 7) + 7) % 7] + 12 * (oct + Math.floor(deg / 7));
    while (this.at < c.currentTime + 0.14) {
      const n = this.n++, bar = Math.floor(n / 8), ch = s.chords[bar % s.chords.length], sec = Math.floor(bar / 8) % 4, t = this.at + (n % 2 ? step * s.swing : 0), i = n % 8;
      const b = B[n % B.length]; if (b !== ".") this.pluck(t, 0.6, note(ch + Number(b), 0), step * 1.6);
      const l = L[n % L.length]; if (l !== "." && sec !== 1) this.pluck(t, 0.42, note(ch + Number(l) + (sec === 3 ? 2 : 0), sec === 2 ? 3 : 2), step * 2.2);
      if (i === 0 && sec !== 0) for (const k of [0, 2, 4]) this.reed(t, 0.045 * s.reed, note(ch + k, 1), step * 7.6); if (sec === 1 && L[n % L.length] !== ".") this.reed(t, 0.09 * s.reed, note(ch + Number(L[n % L.length]), 2), step * 1.7);
      if (W[n % W.length] === "x") this.wood(t, 0.10, i % 4 ? 980 : 780, this.music); const d = D[n % D.length]; if (d === "X") { this.thud(t, 0.55, 110, 46, 0.2, "sine", this.music); this.hiss(t, 0.08, 0.03, 900, 0.7, 400, "bandpass", this.music); } else if (d === "x") this.hiss(t, 0.12, 0.07, 2100, 0.8, 1300, "bandpass", this.music);
      this.at += step;
    }
  }
  ui(k: "move" | "ok" | "back" | "good" | "bad") { if (!this.ctx) return; const t = this.ctx.currentTime; if (k === "move") this.wood(t, 0.16, 900); else if (k === "ok") { this.wood(t, 0.3, 620); this.wood(t + 0.05, 0.2, 940); } else if (k === "back") this.wood(t, 0.22, 440); else if (k === "good") { this.bell(t, 0.2, 880, 0.9); this.bell(t + 0.1, 0.2, 1320, 1.1); } else this.thud(t, 0.2, 160, 90, 0.2, "triangle"); }
  event(e: Event) {
    if (!this.ctx) return; const t = this.ctx.currentTime, w = Math.max(0, Math.min(3, e.w));
    if (e.k === "hit") { if (e.via === "body") { this.thud(t, [0.4, 0.55, 0.75, 0.95][w], [190, 160, 130, 105][w], [80, 62, 48, 36][w], [0.08, 0.12, 0.18, 0.28][w]); this.hiss(t, [0.4, 0.5, 0.62, 0.75][w], [0.04, 0.06, 0.09, 0.14][w], [2600, 2000, 1500, 1100][w], 0.6, 380); this.wood(t, 0.22 + w * 0.06, [520, 430, 340, 260][w]); } else { this.thud(t, 0.5 + w * 0.12, 92, 38, 0.3 + w * 0.06, "sine"); this.hiss(t, 0.3 + w * 0.06, 0.16, 520, 1.4, 120); this.hiss(t + 0.02, 0.16, 0.2, 5200, 2.5, 1500); } }
    else if (e.k === "block") { this.wood(t, 0.34 + w * 0.08, [760, 640, 520, 400][w]); this.hiss(t, 0.18 + w * 0.05, 0.05, 1300, 1, 600); if (e.via !== "body") this.thud(t, 0.3, 110, 60, 0.16); }
    else if (e.k === "swing") this.hiss(t, [0.05, 0.08, 0.13][Math.min(2, w)], [0.09, 0.13, 0.18][Math.min(2, w)], [2200, 1500, 950][Math.min(2, w)], 1.2, [700, 480, 300][Math.min(2, w)], "bandpass", this.sfx, 0.03);
    else if (e.k === "tug") { if (e.note === "miss") this.hiss(t, 0.12, 0.12, 800, 1.2, 420, "bandpass", this.sfx, 0.02); else { this.creak(t, e.note === "clash" ? 0.34 : 0.2, e.note === "clash" ? 16 : 6, 210, e.note === "clash" ? 420 : 330); this.thud(t, 0.5, 150, 62, 0.12, "triangle"); this.hiss(t, 0.26, 0.07, 1500, 1.4, 500); } }
    else if (e.k === "snap") { this.hiss(t, 0.6, 0.05, 4200, 0.8, 1100); this.thud(t, 0.55, 240, 70, 0.14, "triangle"); this.creak(t + 0.03, 0.16, 5, 420, 300); }
    else if (e.k === "wave") { this.hiss(t, 0.24, 0.3, 380, 0.9, 1300, "bandpass", this.sfx, 0.07); this.thud(t, 0.32, 110, 58, 0.1); }
    else if (e.k === "reel") for (let i = 0; i < 4; i++) { this.wood(t + i * 0.042, 0.16 + i * 0.03, 520 + i * 70); this.creak(t + i * 0.042, 0.08, 2, 260 + i * 40, 300 + i * 40); }
    else if (e.k === "super") { this.bell(t, 0.42, 196, 1.9); this.thud(t, 0.7, 70, 30, 0.8); this.hiss(t, 0.3, 0.6, 180, 0.7, 4200, "bandpass", this.sfx, 0.35); }
    else if (e.k === "retie") { this.hiss(t, 0.18, 0.16, 1700, 0.9, 700); this.wood(t + 0.1, 0.22, 480); this.creak(t + 0.12, 0.12, 4, 240, 320); }
    else if (e.k === "throw") { this.hiss(t, 0.3, 0.12, 700, 1, 260); this.thud(t, 0.4, 150, 90, 0.1, "triangle"); }
    else if (e.k === "tech") { this.wood(t, 0.4, 1100); this.wood(t + 0.04, 0.3, 820); }
    else if (e.k === "peg") { this.wood(t, 0.5, 300); this.thud(t, 0.5, 130, 50, 0.1); } else if (e.k === "zip") { this.hiss(t, 0.24, 0.2, 900, 2, 3200); this.creak(t, 0.1, 6, 300, 620); }
    else if (e.k === "land") { this.thud(t, 0.16 + w * 0.12, 95, 48, 0.09); this.hiss(t, 0.05 + w * 0.05, 0.05, 700, 0.8, 300); }
    else if (e.k === "down") { this.thud(t, 0.6, 88, 34, 0.24); this.hiss(t, 0.25, 0.14, 500, 0.7, 160); }
    else if (e.k === "dash") this.hiss(t, 0.12, 0.12, 900, 0.9, 420, "bandpass", this.sfx, 0.02); else if (e.k === "jump") this.hiss(t, 0.08, 0.1, 600, 1, 1400, "bandpass", this.sfx, 0.02);
    else if (e.k === "round") { this.wood(t, 0.3, 700); this.wood(t + 0.24, 0.3, 700); } else if (e.k === "fight") { this.bell(t, 0.4, 392, 1.2); this.thud(t, 0.6, 120, 44, 0.3); } else if (e.k === "ko") { this.bell(t, 0.5, 147, 2.6); this.thud(t, 0.9, 80, 26, 0.9); this.hiss(t, 0.4, 0.5, 1200, 0.5, 120); }
  }
}
