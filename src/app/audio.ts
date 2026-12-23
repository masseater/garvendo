import { PHASE, type Event, type World } from "../sim/types.ts";
import { ropeSpan, tied } from "../sim/world.ts";
import { U } from "../tuning.ts";
type Sheet = { mark: number; bank: Record<string, [number, number][]>; loops: Record<string, [number, number]> };
const SONGS = [["pit", 24 * 240 / 102], ["abattoir", 20 * 240 / 84], ["rooftop", 28 * 240 / 136], ["furnace", 24 * 240 / 118], ["title", 12 * 240 / 72]] as const, LEAD = 0.25, VOICE = [1, 0.86, 1.1, 1.04];
export class Audio {
  ctx: AudioContext | null = null; vol = { sfx: 0.8, music: 0.5 }; song = -1;
  private sfx!: GainNode; private music!: GainNode; private tone!: BiquadFilterNode; private duck!: GainNode; private sheet: Sheet | null = null; private fx: AudioBuffer | null = null; private shift = 0; private turn = new Map<string, number>(); private last = new Map<string, number>();
  private songs = new Map<number, Promise<AudioBuffer | null>>(); private now: { i: number; s: AudioBufferSourceNode; g: GainNode } | null = null; private loops = new Map<string, GainNode>(); private dark = false; private mid = 0; private heat = 0; private gap = 0; private cast = [0, 1];
  private readonly early = Promise.all([fetch("./audio/fx.json").then((r) => (r.ok ? (r.json() as Promise<Sheet>) : null)), fetch("./audio/fx.m4a").then((r) => (r.ok ? r.arrayBuffer() : null))]).catch(() => [null, null] as const);
  wake() {
    if (this.ctx) { if (this.ctx.state === "suspended" && !document.hidden) void this.ctx.resume(); return; }
    const c = new AudioContext({ latencyHint: "interactive" }); this.ctx = c; const out = c.createDynamicsCompressor(); out.threshold.value = -5; out.knee.value = 3; out.ratio.value = 16; out.attack.value = 0.001; out.release.value = 0.12; out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(out); this.music = c.createGain(); this.duck = c.createGain(); this.tone = c.createBiquadFilter(); this.tone.type = "lowpass"; this.tone.frequency.value = 18000; this.music.connect(this.tone); this.tone.connect(this.duck); this.duck.connect(out); this.volume(); void this.open(c); if (this.song >= 0) void this.start(this.song);
  }
  private async open(c: AudioContext) {
    const [sheet, raw] = await this.early; if (!sheet || !raw) return; const b = await c.decodeAudioData(raw), x = b.getChannelData(0), from = Math.floor((sheet.mark - 0.2) * b.sampleRate), n = Math.floor(0.35 * b.sampleRate); let top = 0; for (let i = from; i < from + n; i++) top = Math.max(top, Math.abs(x[i])); let at = from; while (at < from + n && Math.abs(x[at]) < top * 0.3) at++;
    this.shift = at / b.sampleRate - sheet.mark; this.fx = b; this.sheet = sheet;
    for (const [k, [s, d]] of Object.entries(sheet.loops)) { const v = c.createBufferSource(), g = c.createGain(); v.buffer = b; v.loop = true; v.loopStart = s + this.shift; v.loopEnd = s + d + this.shift; g.gain.value = 0; v.connect(g); g.connect(this.sfx); v.start(0, s + this.shift); this.loops.set(k, g); }
  }
  volume() { if (!this.ctx) return; const t = this.ctx.currentTime; this.sfx.gain.setTargetAtTime(this.vol.sfx * 0.85, t, 0.02); this.music.gain.setTargetAtTime(this.vol.music * 0.9, t, 0.02); }
  hush(on: boolean) { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
  play(i: number) { if (i === this.song) return; this.song = i; if (this.ctx) void this.start(i); }
  private async start(i: number) {
    const c = this.ctx!; if (this.now) { const { s, g } = this.now; g.gain.setTargetAtTime(0, c.currentTime, 0.12); s.stop(c.currentTime + 0.8); this.now = null; }
    if (!this.songs.has(i)) { for (const k of this.songs.keys()) if (k !== 4) this.songs.delete(k); this.songs.set(i, fetch(`./audio/${SONGS[i][0]}.m4a`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => c.decodeAudioData(b)).catch(() => { this.songs.delete(i); return null; })); }
    const b = await this.songs.get(i); if (!b || this.song !== i || this.now) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + SONGS[i][1]; s.connect(g); g.connect(this.music); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + 0.03); s.start(0, LEAD); this.now = { i, s, g };
  }
  mood(dark: boolean) { if (dark === this.dark || !this.ctx) return; this.dark = dark; this.tone.frequency.setTargetAtTime(dark ? 420 : 18000, this.ctx.currentTime, dark ? 0.03 : 0.12); }
  private dip(v: number, d: number) { const g = this.duck.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, 0.01); g.setTargetAtTime(1, t + d, 0.35); }
  private hit(k: string, v = 1, x = this.mid, rate = 1, wait = 0) {
    const c = this.ctx, b = this.sheet?.bank[k]; if (!c || !b || !this.fx || c.state !== "running") return; const t = c.currentTime + wait; if (t - (this.last.get(k) ?? -1) < 0.03) return; this.last.set(k, t); const n = ((this.turn.get(k) ?? 0) + 1 + (b.length > 2 && Math.random() < 0.5 ? 1 : 0)) % b.length; this.turn.set(k, n);
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.fx; s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); g.gain.value = v; p.pan.value = Math.max(-0.6, Math.min(0.6, (x - this.mid) / (900 * U))); s.connect(g); g.connect(p); p.connect(this.sfx); s.start(t, Math.max(0, b[n][0] + this.shift - 0.001), b[n][1] + 0.02);
  }
  follow(w: World | null) {
    if (!this.ctx || !this.sheet) return; const t = this.ctx.currentTime, to = (k: string, v: number, s: number) => this.loops.get(k)?.gain.setTargetAtTime(v, t, s);
    if (!w) { to("crowd", 0, 0.3); to("slack", 0, 0.05); to("strain", 0, 0.05); return; }
    const [a, b] = w.p; this.cast = [a.ch, b.ch]; const gap = Math.abs(a.x - b.x), move = Math.abs(gap - this.gap) / U, on = tied(w) && w.phase === PHASE.FIGHT, spare = (w.rope - ropeSpan(w)) / U; this.gap = gap; this.mid = (a.x + b.x) / 2; this.heat *= 0.994;
    to("crowd", 0.32 + Math.min(0.5, this.heat) + (Math.min(a.hp, b.hp) < 300 ? 0.15 : 0), 0.25); to("slack", on && w.stop === 0 && spare > 12 ? Math.min(0.55, move * 0.07) : 0, 0.05); to("strain", on && spare <= 12 ? Math.min(0.9, 0.12 + w.hot / 160) : 0, 0.08);
  }
  ui(k: "move" | "ok" | "back" | "good") { this.hit(k); }
  event(e: Event) {
    if (!this.ctx) return; const w = Math.max(0, Math.min(3, e.w)), x = e.x || this.mid; if (e.k === "hit") this.heat = Math.min(0.6, this.heat + 0.04 + w * 0.05);
    switch (e.k) {
      case "hit": if (e.via === "body") this.hit(`hit${w}`, 1, x); else { this.hit("chainhit", 0.7 + w * 0.1, x); if (w === 3) this.hit("hit3", 0.8, x); } if (w >= 2) { this.hit("pain", 0.8, x, VOICE[this.cast[1 - e.who] ?? 0], 0.05); this.dip(0.6, 0.12); } break;
      case "block": this.hit(`block${Math.min(2, w)}`, 1, x); break;
      case "swing": this.hit(`swing${Math.min(2, w)}`, 1, x); break;
      case "lash": this.hit("lash", 1, x); break;
      case "tug": if (e.note === "miss" || e.note === "guardmiss") this.hit("miss", 1, x); else if (e.note === "clash") { this.hit("clash", 1, x); this.heat = 0.6; } else this.hit(e.note === "haul" || e.note === "guard" ? "haul" : "tug", 1, x); break;
      case "snap": this.hit("snap", 1, x); this.dip(0.5, 0.15); this.heat = 0.6; break;
      case "wave": this.hit("wave", e.w || e.note ? 1 : 0.6, x); break;
      case "reel": this.hit(e.note === "hot" ? "hot" : e.note === "out" ? "out" : "reel", 1, x); break;
      case "super": this.hit("super", 1, x); this.dip(0.25, 0.9); this.heat = 0.6; this.hit("cheer", 0.7, this.mid, 1, 0.25); break;
      case "retie": this.hit("retie"); break;
      case "throw": this.hit("grab", 1, x); break;
      case "spin": this.hit("spin", 1, x); break;
      case "crash": this.hit("crash", 1, x); this.dip(0.4, 0.25); this.hit("cheer", 0.6, this.mid, 1.04, 0.12); break;
      case "tech": this.hit("tech", 1, x); break;
      case "peg": this.hit("peg", 1, x); break;
      case "zip": this.hit("zip", 1, x); break;
      case "land": this.hit("land", 1 + w * 0.6, x); break;
      case "down": this.hit("down", 1, x); break;
      case "dash": this.hit("dash", 1, x); break;
      case "jump": this.hit("jump", 1, x); break;
      case "boast": this.hit("tug", 1, x); this.hit("cheer", 0.55, this.mid, 1.02, 0.06); this.heat = 0.5; break;
      case "round": this.hit("round"); break;
      case "fight": this.hit("fight"); this.hit("cheer", 0.8, this.mid, 1, 0.1); break;
      case "ko": this.hit("ko"); this.dip(0.15, 1.6); this.hit("cheer", 1.2, this.mid, 0.98, 0.35); break;
    }
  }
}
