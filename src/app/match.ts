import { CAST } from "../sim/cast.ts";
import type { Cpu } from "../sim/cpu.ts";
import { PHASE, S, type World } from "../sim/types.ts";
import { createWorld, hashWorld, moveOf, normalize, step } from "../sim/world.ts";
import { dataVersion, pack, unpack, type Replay } from "./store.ts";
export type Setup = { chars: [number, number]; skins: [number, number]; stage: number };
export type Tally = { open: string; cause: Map<string, { n: number; dmg: number }>; last: string; by: string; rope: number; maxCombo: number };
const tally = (): Tally => ({ open: "", cause: new Map(), last: "", by: "", rope: 0, maxCombo: 0 });
export class Match {
  w: World; log = new Uint8Array(1 << 14); n = 0; baited: [number, number] = [-99, -99]; cpus: [Cpu | null, Cpu | null] = [null, null]; tallies: [Tally, Tally] = [tally(), tally()]; tape: Uint8Array | null = null; tapeEnd = 0; tapeHash = 0; callouts: [{ text: string; t: number }, { text: string; t: number }] = [{ text: "", t: 0 }, { text: "", t: 0 }];
  constructor(public setup: Setup, rules = 0) { this.w = createWorld(setup.chars[0], setup.chars[1], rules); }
  static from(r: Replay) { const m = new Match({ chars: r.chars, skins: r.skins, stage: r.stage }); m.tape = unpack(r.data, r.frames); m.tapeEnd = r.frames; m.tapeHash = r.hash; return m; }
  get over() { return this.w.phase === PHASE.END; }
  get finished() { return this.tape !== null && this.n >= this.tapeEnd; }
  get same() { return hashWorld(this.w) === this.tapeHash; }
  tick(a: number, b: number) {
    const w = this.w; let i0 = this.cpus[0] ? this.cpus[0].next(w) : a, i1 = this.cpus[1] ? this.cpus[1].next(w) : b; if (this.tape) { if (this.finished) return; i0 = this.tape[this.n * 2]; i1 = this.tape[this.n * 2 + 1]; }
    i0 = normalize(i0); i1 = normalize(i1); if ((this.n + 1) * 2 > this.log.length) { const l = new Uint8Array(this.log.length * 2); l.set(this.log); this.log = l; } this.log[this.n * 2] = i0; this.log[this.n * 2 + 1] = i1; this.n++;
    const h = [w.p[0].hp, w.p[1].hp]; step(w, i0, i1);
    this.callouts.forEach((c, i) => { if (c.t > 0) c.t--; if (w.p[i].st === S.FREE || w.p[i].st === S.BLOCK) c.t = Math.min(c.t, 30); });
    for (const e of w.ev) if (e.k === "tug" && (e.note === "self" || e.note === "guardmiss")) this.baited[e.who as 0 | 1] = this.n;
    const trade = w.ev.filter((e) => e.k === "hit" && e.who >= 0).length > 1, cause = (v: 0 | 1, note: string) => note === "連続技" ? note : trade ? "相打ち" : this.n - this.baited[v] < 48 && !note.startsWith("足が浮いた") ? "踏ん張った相手を引いた" : note;
    for (const e of w.ev) if (e.k === "hit" && e.who >= 0) { const v = (1 - e.who) as 0 | 1, m = moveOf(w.p[e.who]), note = cause(v, e.note), t = this.tallies[v], dmg = Math.max(0, h[v] - w.p[v].hp), why = note === "連続技" && t.open ? t.open : (t.open = note), c = t.cause.get(why) ?? { n: 0, dmg: 0 }; c.n++; c.dmg += dmg; t.cause.set(why, c); if (e.via !== "body") t.rope += dmg; t.last = note; if (m) t.by = m.name; this.tallies[e.who as 0 | 1].maxCombo = Math.max(this.tallies[e.who as 0 | 1].maxCombo, w.p[e.who].comboDmg); if (note !== "連続技") this.callouts[v] = { text: note, t: 80 }; } else if (e.k === "throw") this.callouts[1 - e.who] = { text: e.note, t: 80 }; else if (e.k === "tech") this.callouts = [{ text: "投げ抜け", t: 60 }, { text: "投げ抜け", t: 60 }]; else if (e.k === "ko" && e.w === 1) { for (const i of [0, 1] as const) if (e.who !== i) { this.tallies[i].last = "時間切れ"; this.tallies[i].by = ""; } } else if (e.k === "round" && w.round > 1) this.callouts = [{ text: "", t: 0 }, { text: "", t: 0 }];
  }
  replay(label: string): Replay { return { v: dataVersion(), chars: this.setup.chars, skins: this.setup.skins, stage: this.setup.stage, data: pack(this.log, this.n), frames: this.n, hash: hashWorld(this.w), when: Date.now(), label, result: this.w.result }; }
  topCause(i: 0 | 1): [string, { n: number; dmg: number }][] { return [...this.tallies[i].cause.entries()].filter(([k]) => k !== "連続技").sort((a, b) => b[1].dmg - a[1].dmg); }
}
export const busy = (w: World) => w.p.some((p) => p.st !== S.FREE) || w.stop > 0 || w.freeze > 0;
export const nameOf = (c: number) => CAST[c].name;
