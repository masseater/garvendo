import { CAST, SLOTS } from "../sim/cast.ts";
import { createCpu, STYLES } from "../sim/cpu.ts";
import { IN, PHASE, type World } from "../sim/types.ts";
import { createWorld, hashWorld, superReady, totalOf } from "../sim/world.ts";
import { U } from "../tuning.ts";
import { MAT, type Mesh } from "../view/geo.ts";
import { INK, PAPER, RUST } from "../view/palette.ts";
import { POSTER } from "../view/pose.ts";
import { soft } from "../view/track.ts";
import { letters, measure } from "../view/type.ts";
import { Gpu } from "../view3/gpu.ts";
import { stock, type Shelf } from "../view3/herd.ts";
import { body, dress, type Cast3 } from "../view3/load.ts";
import { BASE, Scene, type Shot } from "../view3/scene3.ts";
import { PLACES } from "../view3/stage3.ts";
import { Audio } from "./audio.ts";
import { Hud, type View } from "./hud.ts";
import { ACTION_NAME, ACTIONS, DEFAULT_KEYS, DEFAULT_PAD, Input, keyName, padName, type Action } from "./input.ts";
import { Match, nameOf, type Setup } from "./match.ts";
import { rehearse } from "./rehearse.ts";
import { dataVersion, load, store, type Replay } from "./store.ts";
import { Drill, LESSONS } from "./teach.ts";
import { DUMMY, exportMoves, KNOBS, GAPS, pose, restoreCast, Training } from "./train.ts";
import { carve, fit, h, Menu, setup, type Item, type Press } from "./ui.ts";
import { ADVICE, BIO, COMMAND, LADDER_WORD, MOVE_NOTE, SPECIAL_NOTE } from "./words.ts";
type Screen = { el: HTMLElement; press: (p: Press) => void; tick?: () => void };
type Kind = "ladder" | "cpu" | "versus" | "teach" | "train" | "replay" | "measure" | "none";
const FACE = ["モズ", "ゴズ", "イタチ", "ヨミ"], RUNGS = [0, 1, 2, 2, 3, 4], RANK = ["シンイリ", "ゴロツキ", "ヨウジンボウ", "シケイシュウ", "ドウモト"], LEVELS = [1, 0.84, 0.7, 0.58, 0.48];
const FRAMING = [[10, 150, 262, 0.62, -10], [14, 138, 270, 0.6, -34], [6, 110, 214, 0.62, -4], [2, 138, 250, 0.5, -12]];
const wrap = (v: number, n: number) => ((v % n) + n) % n;
class App {
  box = document.querySelector<HTMLElement>("#box")!; ui = document.querySelector<HTMLElement>("#ui")!;  scene: Scene; level = 0; slow = { n: 0, sum: 0 }; input = new Input(window); audio = new Audio(); save = load(); hud = new Hud(); size = [1600, 900];
  kind: Kind = "none"; match: Match | null = null; still: World = createWorld(0, 3); skins: [number, number] = [0, 0]; screen: Screen | null = null; paused = false; extra: HTMLElement[] = []; train: Training | null = null; speed = 1; lesson = 0; drill: Drill | null = null; ladder = { who: 0, skin: 0, rung: 0, foes: [] as number[], tries: 0 }; pick: Setup & { level: number } = { chars: [0, 3], skins: [0, 0], stage: 0, level: 1 }; banner = ""; ticks = 0; after: (() => void) | null = null; edit: { slot: number; knob: number } | null = null; calls = [carve(h("div", "call slab l"), 5), carve(h("div", "call slab r"), 9)]; probe: { t: number[]; cpu: number[]; end: number; size: [number, number]; lat: number[] } | null = null; veiled = false; lost = false; hold = location.hash === "#hold";
  constructor(public gpu: Gpu, bodies: Cast3[], shelf: Shelf) { this.scene = new Scene(gpu, bodies, shelf, 0); }
  start() {
    this.input.keys = this.save.keys; this.input.pads = this.save.pads; this.input.choice = this.save.choice; this.applySettings();
    const wake = () => this.audio.wake(); addEventListener("keydown", wake); addEventListener("pointerdown", wake); addEventListener("resize", () => this.resize()); this.resize();
    document.addEventListener("visibilitychange", () => { this.audio.hush(document.hidden); if (document.hidden) this.suspend(); }); addEventListener("blur", () => this.suspend());
    this.gpu.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; }); this.gpu.canvas.addEventListener("webglcontextrestored", () => location.reload());
    this.title(); requestAnimationFrame((t) => this.loop(t));
  }
  suspend() { if (this.match && !this.screen && !this.paused && this.kind !== "measure") this.pause(); }
  applySettings() { this.audio.vol = { sfx: this.save.sfx / 10, music: this.save.music / 10 }; this.audio.volume(); this.scene.reduce = this.save.reduce; }
  resize() { this.size = fit(this.box); }
  target(): [number, number] { const s = this.probe ? 1440 : this.save.scale || Math.min(1440, Math.round(this.size[1] * devicePixelRatio)); const h = this.probe || this.save.scale ? s : Math.round(s * LEVELS[this.level]); return [Math.round((h * 16) / 9), h]; }
  private ease(dt: number) { if (this.probe || this.save.scale || dt > 100) return; const q = this.slow; q.n++; q.sum += dt; if (q.n < 90) return; if (q.sum / q.n > 18.6 && this.level < LEVELS.length - 1) this.level++; q.n = q.sum = 0; }
  private last = 0; private acc = 0;
  loop(ts: number) {
    requestAnimationFrame((t) => this.loop(t)); if (this.lost || this.hold) return; const dt = this.last ? ts - this.last : 16.67; this.last = ts; let n: number;
    if (Math.abs(dt - 16.667) < 2.4) { n = 1; this.acc = 0; } else { this.acc = Math.min(this.acc + dt, 67); n = Math.floor(this.acc / 16.6); this.acc -= n * 16.6; }
    this.ease(dt); const a = performance.now(); for (let i = 0; i < n; i++) this.tick(); if (n) this.draw(); if (this.probe) this.sample(dt, performance.now() - a);
  }
  get world() { return this.match?.w ?? this.still; }
  tick() {
    this.ticks++; this.input.poll(); const p = this.input.menu();
    if (this.screen) { if (this.input.capture === null) this.screen.press(p); this.screen?.tick?.(); this.input.read(); }
    else if (this.match && p.pause && this.kind !== "measure") { this.pause(); this.input.read(); }
    if (this.match && !this.paused) this.play(); else if (!this.match) this.scene.advance(this.still); this.audio.follow(this.match && !this.paused && !this.screen ? this.match.w : null);
    if (this.edit && this.train) this.scene.advance(this.match!.w);
  }
  play() {
    if (this.match!.w.phase === PHASE.INTRO) this.warm?.(4);
    const m = this.match!, n = this.fall(m.w) ?? (this.kind === "replay" ? this.speed : 1); let [a, b] = this.screen ? [0, 0] : this.input.read(); if (!n) { this.scene.eon++; this.hud.advance(m.w); return; } const once = this.falling;
    for (let i = 0; i < n; i++) {
      if (this.kind === "train") { const t = this.train!; if (t.frozen && !t.once) return; t.once = false; [a, b] = t.inputs(a); } else if (this.kind === "teach") { b = this.drill!.foe(m.w); if (this.drill!.done) a = 0; }
      m.tick(a, b); this.scene.events(m.w, m.w.ev); if (n < 4 || i === 0) for (const e of m.w.ev) this.audio.event(e); if (!once || i === n - 1) { this.scene.advance(m.w); this.hud.advance(m.w); } this.audio.mood(m.w.freeze > 0);
      if (this.kind === "train") { this.train!.after(); this.readout(); } if (this.kind === "teach") this.teachTick();
      if (this.kind !== "teach" && this.kind !== "train" && !this.screen && this.kind !== "measure") { if (m.over || (this.kind === "replay" && m.finished)) { this.finish(); return; } }
    }
    m.callouts.forEach((c, i) => { const e = this.calls[i], on = c.t > 0 && !this.screen && this.kind !== "teach"; e.style.visibility = on ? "visible" : "hidden"; if (on && e.textContent !== c.text) e.textContent = c.text; });
  }
  private warm: ((budget: number) => void) | null = null; private falling = false; private drift = 1; private fallen = 0;
  private fall(w: World): number | null {
    const ko = w.phase === PHASE.KO && this.speed === 1 && this.kind !== "train" && this.kind !== "measure"; this.falling = ko; if (!ko) { this.fallen = 0; this.drift = 1; this.scene.blend = 1; return null; }
    const held = w.stop > 0, rate = w.p.every((f) => f.hp > 0) ? 1 : held ? 0.55 : 0.22 + 0.78 * soft((this.fallen - 8) / 16); this.drift += rate; if (this.drift < 1) { this.scene.blend = this.drift; return 0; }
    this.drift = Math.min(1, this.drift - 1 + (rate === 1 ? 0.08 : 0)); if (!held) this.fallen++; this.scene.snap(); this.scene.blend = this.drift; return w.phaseT < 60 ? 3 - (w.phaseT % 3) : 1;
  }
  draw() { if (this.veiled) return; const [W, H] = this.target(); this.scene.render(this.world, W, H); }
  mount(el: HTMLElement, press: Screen["press"], tick?: Screen["tick"]) { this.unmount(); this.ui.append(el); this.screen = { el, press, tick }; this.input.settle(); }
  unmount() { this.screen?.el.remove(); this.screen = null; }
  clear() { this.unmount(); for (const e of this.extra) e.remove(); this.extra = []; for (const c of this.calls) c.style.visibility = "hidden"; }
  add(e: HTMLElement) { this.ui.append(e); this.extra.push(e); return e; }
  sound = (k: "move" | "ok" | "back") => this.audio.ui(k);
  menu(items: Item[], onMove?: (i: Item) => void, cls = "menu") { return new Menu(items, onMove, this.sound, cls); }
  diorama(a: number, b: number, skins: [number, number], stage: number, x0: number, x1: number, shot: Shot) { this.match = null; this.still = createWorld(a, b); this.still.phase = PHASE.FIGHT; this.still.p[0].x = x0 * U; this.still.p[1].x = x1 * U; this.skins = skins; this.scene.setStage(stage); this.scene.reset(this.still, skins); this.scene.shot = shot; Object.assign(this.scene.cam, shot); this.scene.boxes = false; }
  private faces = new Map<string, HTMLCanvasElement>();
  portrait(c: number, skin: number): HTMLCanvasElement {
    const key = `${c}${skin}`, old = this.faces.get(key); if (old) return old; const S = this.scene, keep = { still: this.still, skins: this.skins, shot: S.shot, overlay: S.overlay, stage: S.stageId }, H = Math.min(1080, Math.max(540, this.target()[1])), W = Math.round((H * 16) / 9), F = FRAMING[c];
    S.overlay = null; this.diorama(c, (c + 1) % 4, [skin, 0], 0, 1300, 2300, { x: 1300 + F[0], y: F[1], w: F[2], orbit: F[3], up: F[4] }); this.still.cut = 9999; S.stance = POSTER[c]; for (let i = 0; i < 60; i++) S.advance(this.still); S.poster = true; S.render(this.still, W, H); S.poster = false; S.stance = null;
    const e = document.createElement("canvas"); e.height = H; e.width = Math.round(H * 0.62); e.getContext("2d")!.drawImage(this.gpu.canvas, (W - e.width) / 2, 0, e.width, H, 0, 0, e.width, H); this.faces.set(key, e);
    S.setStage(keep.stage); this.still = keep.still; this.skins = keep.skins; S.reset(this.still, keep.skins); S.shot = keep.shot; if (keep.shot) Object.assign(S.cam, keep.shot); S.overlay = keep.overlay; return e;
  }
  title() {
    this.leave(); this.audio.play(4); const c = this.ticks % 4; this.diorama(c, (c + 1) % 4, [0, 0], [0, 1, 2, 3][c], 1325, 1560, { x: 1262, y: 176, w: 800, orbit: -0.16, up: -46 }); this.still.p[0].face = 1;
    this.scene.overlay = (m, v) => { const k = v.k, s = "ガルヴェンド", z = 200, x = v.x + 62 * k, y = v.y - 262 * k; letters(m, s, x + 7 * k, y - 7 * k, z * k, INK, MAT.FLAT, 9 * k); letters(m, s, x + 7 * k, y - 7 * k, z * k, RUST, MAT.FLAT, 0); letters(m, s, x, y, z * k, PAPER, MAT.FLAT, 0); };
    const go = (k: Kind) => () => this.choose(k), say = h("p", "say"), first = !this.save.taught;
    const items: Item[] = [
      { id: "teach", big: "テホドキ", text: "手ほどき", say: "鎖の使い方を、動かしながら5つ覚える。最後に一本勝負。", go: () => this.teach(0) },
      { id: "ladder", big: "カチヌキ", text: "勝ち抜き", say: "6人を順に倒す。相手ごとに癖がある。", go: go("ladder") }, { id: "cpu", big: "ヒトリ", text: "CPU戦", say: "相手と強さを選んで1試合。", go: go("cpu") }, { id: "versus", big: "フタリ", text: "2人対戦", say: "同じ画面で2人が戦う。", go: go("versus") },
      { id: "train", big: "ケイコ", text: "稽古", say: "発生や有利不利、当たり判定を見ながら練習する。技の数値もその場で変えられる。", go: go("train") }, { id: "replays", big: "サイセイ", text: "記録の再生", say: "このブラウザに残った試合を見直す。", go: () => this.replays() }, { id: "settings", big: "シタク", text: "設定と操作", say: "ボタンの割り当て、音量、揺れの強さ、描画の細かさ。", go: () => this.settings() }, { id: "measure", big: "ハカル", text: "計測", say: "押すだけで、1440pの描画速度と入力の遅れを測る。", go: () => this.measure() },
    ]; if (!first) items.push(items.shift()!);
    const menu = this.menu(items, (i) => { say.textContent = i.say ?? ""; }), el = h("div", "#title", carve(h("div", "panel sheet", menu.el, say), 3, "tr", 1), carve(h("div", "lead slab", "踏ん張れ。引かれるぞ。"), 8)); this.mount(el, (p) => menu.press(p));
  }
  leave() { this.clear(); this.veiled = false; this.kind = "none"; this.match = null; this.paused = false; this.train = null; this.edit = null; this.scene.overlay = null; this.scene.shot = null; this.scene.boxes = false; this.hud.showStrip = false; this.hud.single = false; this.hud.quiet = false; this.probe = null; this.speed = 1; this.input.solo = true; restoreCast(); this.audio.mood(false); }
  foot(...p: [string, string][]) { return h("div", "foot slab", ...p.map(([k, t]) => h("span", "", h("b", "", k), t))); }
  choose(kind: Kind) {
    this.leave(); const q = this.pick, steps: ("a" | "b" | "stage" | "level")[] = kind === "ladder" ? ["a"] : kind === "versus" || kind === "train" ? ["a", "b", "stage"] : ["a", "b", "level", "stage"], who = kind === "versus" ? ["1P", "2P"] : ["あなた", "相手"]; let at = 0;
    const el = h("div", "#pick"), head = carve(h("div", "head slab big", { ladder: "カチヌキ", cpu: "ヒトリ", versus: "フタリ", train: "ケイコ" }[kind as "cpu"]), 4, "r"), C = carve(h("div", "choice sheet"), 23), bio = h("div", "bio"), row = h("div", "strips");
    const cells = FACE.map((name, c) => { const e = carve(h("div", "strip", h("div", "name big", name), h("div", "tags")), c * 9 + 40, "lr", 0.7); e.addEventListener("click", () => { if (c === value()) press({ x: 0, y: 0, ok: true, back: false, pause: false }); else set(c); }); row.append(e); return e; });
    el.append(row, bio, head, C, this.foot(["←→", "選ぶ"], ["↑↓", "配色"], ["弱 / Enter", "決める"], ["強 / Esc", "戻る"]));
    const people = () => steps[at] === "a" || steps[at] === "b", now = () => (steps[at] === "b" ? 1 : 0), dressed = (c: number) => (c === q.chars[now()] ? q.skins[now()] : steps[at] === "b" && c === q.chars[0] ? q.skins[0] : 0);
    const show = () => this.diorama(q.chars[0], q.chars[1], q.skins, q.stage, 1192, 1408, { x: 1300, y: 88, w: 760, up: -10 });
    const paint = () => {
      const s = steps[at]; el.classList.toggle("people", people()); this.veiled = people();
      if (people()) { const c = q.chars[now()], b = BIO[c]; cells.forEach((e, k) => { e.classList.toggle("on", k === c); const tags = [0, 1].filter((i) => i <= now() && q.chars[i] === k).map((i) => h("span", i ? "foe" : "", who[i])); e.classList.toggle("held", k !== c && tags.length > 0); e.querySelector(".tags")!.replaceChildren(...tags); }); bio.replaceChildren(h("h3", "", CAST[c].title), h("div", "big", FACE[c]), h("p", "", b.way), h("h4", "", "鎖"), h("p", "", b.rope), h("h4", "", "勝ち筋"), h("p", "", b.plan), h("h4", "", "弱み"), h("p", "", b.weak)); return; }
      const opts = s === "stage" ? PLACES : RANK, cur = value(); show(); C.replaceChildren(h("h2", "", s === "stage" ? "場所" : "相手の強さ"), h("div", "opts", ...opts.map((o, i) => { const r = carve(h("div", "row" + (i === cur ? " on" : ""), h("span", "big", o)), i * 5); r.addEventListener("click", () => { if (i === value()) press({ x: 0, y: 0, ok: true, back: false, pause: false }); else set(i); }); return r; })), h("p", "", s === "level" ? `${STYLES[q.level].name}。${STYLES[q.level].note}。` : this.scene.set.gloss));
    };
    const value = () => { const s = steps[at]; return s === "stage" ? q.stage : s === "level" ? q.level : q.chars[now()]; }, apart = () => { if (q.chars[0] === q.chars[1] && q.skins[0] === q.skins[1]) q.skins[1] = 1 - q.skins[0]; };
    const set = (v: number) => { const s = steps[at]; if (s === "stage") q.stage = wrap(v, 4); else if (s === "level") q.level = wrap(v, 5); else { q.chars[now()] = wrap(v, 4); apart(); } this.audio.ui("move"); paint(); };
    const press = (p: Press) => {
      if (p.x) set(value() + p.x); if (p.y && people()) { q.skins[now()] = 1 - q.skins[now()]; if (steps[at] === "b" && q.chars[0] === q.chars[1] && q.skins[0] === q.skins[1]) q.skins[0] = 1 - q.skins[1]; this.audio.ui("move"); paint(); }
      if (p.back) { this.audio.ui("back"); if (at === 0) { this.title(); return; } at--; paint(); } else if (p.ok) { this.audio.ui("ok"); if (++at >= steps.length) { at--; this.begin(kind); } else { apart(); paint(); } }
    };
    show(); paint(); this.mount(el, press, () => { if (!people()) return; const k = cells.findIndex((e, c) => e.dataset.face !== `${c}${dressed(c)}`); if (k < 0) return; const e = cells[k], f = this.portrait(k, dressed(k)); e.dataset.face = `${k}${dressed(k)}`; e.querySelector("canvas")?.remove(); e.prepend(f); }); this.kind = "none";
  }
  begin(kind: Kind) {
    if (kind === "ladder") { const a = this.pick.chars[0], o = [0, 1, 2, 3].filter((c) => c !== a), k = this.ticks % 3; this.ladder = { who: a, skin: this.pick.skins[0], rung: 0, foes: [o[k], o[(k + 1) % 3], o[(k + 2) % 3], a, o[(k + 1) % 3], o[k]], tries: 0 }; this.climb(); return; }
    const s: Setup = { chars: [...this.pick.chars], skins: [...this.pick.skins], stage: this.pick.stage }; if (s.chars[0] === s.chars[1] && s.skins[0] === s.skins[1]) s.skins[1] = 1 - s.skins[0]; this.fight(kind, s, this.pick.level);
  }
  fight(kind: Kind, s: Setup, level: number) {
    this.leave(); this.kind = kind; const m = new Match(s); this.enter(m); this.input.solo = kind !== "versus"; if (kind === "cpu" || kind === "ladder") { m.cpus[1] = createCpu(1, (Date.now() & 0xffff) + 17, STYLES[level]); this.warm = rehearse(s.chars, level); }
    if (kind === "train") { this.train = new Training(m.w); this.train.reset(); this.hud.single = true; this.hud.showStrip = true; this.scene.boxes = true; this.trainPanels(); }
    this.after = () => this.fight(kind, s, level);
  }
  enter(m: Match) { this.match = m; this.warm = null; this.skins = m.setup.skins; this.scene.setStage(m.setup.stage); this.scene.sky = this.kind === "teach" ? 0.2 : 0; this.scene.base = this.kind === "teach" || this.kind === "train" ? 1080 : BASE; this.scene.reset(m.w, m.setup.skins); this.hud.reset(); this.scene.shot = null; this.scene.overlay = (mesh: Mesh, v: View) => this.hud.draw(mesh, this.world, v); this.audio.play(m.setup.stage); this.ui.append(...this.calls); this.input.settle(); this.paused = false; }
  climb() {
    const l = this.ladder, foe = l.foes[l.rung], lv = RUNGS[l.rung], stage = [0, 2, 1, 3, 0, 3][l.rung], skin = foe === l.who ? 1 - l.skin : l.rung >= 4 ? 1 : 0; this.leave(); this.diorama(l.who, foe, [l.skin, skin], stage, 1165, 1435, { x: 1300, y: 62, w: 680, up: -10 }); let t = 0; const go = () => { this.fight("ladder", { chars: [l.who, foe], skins: [l.skin, skin], stage }, lv); this.after = () => { l.tries++; this.climb(); }; };
    const mid = carve(h("div", "mid slab", h("p", "", `${l.rung + 1}人目　${LADDER_WORD[l.rung]}`), h("h1", "big", FACE[foe]), h("p", "", `${STYLES[lv].name}。${STYLES[lv].note}。`)), 31, "tb", 0.9); mid.style.top = "auto"; mid.style.bottom = "3.4rem";
    this.mount(h("div", "#card", mid), (p) => { if (p.back) this.title(); else if (p.ok || t > 260) go(); }, () => { t++; });
  }
  finish() {
    const m = this.match!, w = m.w, kind = this.kind; if (kind === "replay") { const same = m.same; this.resultPanel(m, h("p", "", same ? "記録した試合と、最後の状態まで一致した。" : "記録と最後の状態が一致しない。")); return; }
    const label = kind === "versus" ? "2人対戦" : kind === "ladder" ? `勝ち抜き ${this.ladder.rung + 1}人目` : `CPU戦 ${STYLES[this.pick.level].name}`; this.save.replays.unshift(m.replay(label)); this.save.replays.length = Math.min(this.save.replays.length, 16);
    if (kind === "ladder" && w.result === 0) { this.save.ladder.best = Math.max(this.save.ladder.best, this.ladder.rung + 1); if (this.ladder.rung === 5) this.save.ladder.clears[this.ladder.who]++; } store(this.save); this.resultPanel(m, null);
  }
  resultPanel(m: Match, extra: HTMLElement | null) {
    const w = m.w, kind = this.kind, r = w.result, lose = (r === 0 ? 1 : 0) as 0 | 1, name = (i: number) => (kind === "versus" ? `${i + 1}P ` : "") + nameOf(m.setup.chars[i]), t = m.tallies[lose], causes = m.topCause(lose), top = Math.max(1, ...causes.map(([, v]) => v.dmg)), mine = kind === "cpu" || kind === "ladder", items: Item[] = [];
    const gap = Math.abs(w.p[0].x - w.p[1].x) / U, wide = Math.max(800, Math.min(1500, (gap + 330) / 0.52)); this.scene.shot = { x: (w.p[0].x + w.p[1].x) / 2 / U - wide * 0.225, y: wide * 0.28125 - 70, w: wide }; this.hud.quiet = true;
    if (kind === "ladder") { if (r === 0) items.push({ id: "next", big: this.ladder.rung === 5 ? "オワリ" : "ツギヘ", text: this.ladder.rung === 5 ? "勝ち抜いた" : "次の相手へ", go: () => { if (this.ladder.rung === 5) this.ending(); else { this.ladder.rung++; this.climb(); } } }); else items.push({ id: "again", big: "モウ一本", text: "同じ相手に挑む", go: () => this.after?.() }); } else if (kind === "replay") items.push({ id: "again", big: "モウ一度".replace("度", ""), text: "もう一度見る", go: () => this.after?.() }); else { items.push({ id: "again", big: "モウ一本", text: "再戦", go: () => this.after?.() }, { id: "change", big: "エラブ", text: "人を選び直す", go: () => this.choose(kind) }); }
    if (kind !== "replay") items.push({ id: "watch", big: "サイセイ", text: "この試合を見直す", go: () => this.watch(this.save.replays[0]) }); items.push({ id: "title", big: "オモテ", text: "題字へ戻る", go: () => this.title() });
    const menu = this.menu(items), bars = h("div", "bars", ...causes.slice(0, 4).map(([k, v]) => { const i = h("i"); i.style.width = `${(v.dmg / top) * 100}%`; return h("div", "", h("span", "", k), i, h("span", "", `${v.n}回で ${v.dmg}`)); }));
    const who = r === 2 ? "引き分け" : mine ? (r === 0 ? "勝ち" : "負け") : `${name(r)} の勝ち`, big = r === 2 ? "ヒキワケ" : mine && r === 1 ? "マケ" : "カチ", advice = causes[0] ? ADVICE[causes[0][0]] : "";
    const panel = carve(h("div", "panel sheet", h("h1", "big", big), h("p", "", `${who}　${w.wins[0]} 対 ${w.wins[1]}`), extra, r !== 2 ? h("h2", "", "決め手") : null, r !== 2 ? h("p", "", t.last === "時間切れ" ? `時間切れ。${name(lose)} の体力が少なかった` : `${name(1 - lose)} の「${t.by}」（${t.last}）`) : null, h("h2", "", mine ? (r === 1 ? "何で体力を失ったか" : "何で体力を奪ったか") : `${name(lose)} は何で体力を失ったか`), bars, advice ? h("p", "", advice) : null, menu.el), 12, "r", 1); this.mount(h("div", "#res", panel), (p) => menu.press(p));
  }
  ending() { this.title(); const l = this.ladder; const menu = this.menu([{ id: "title", big: "オモテ", text: "題字へ戻る", go: () => this.title() }]); this.diorama(l.who, l.who, [l.skin, 1 - l.skin], 0, 1420, 2380, { x: 1300, y: 120, w: 620, up: -20 }); this.still.cut = 9999; this.scene.overlay = null; this.mount(h("div", "#res", carve(h("div", "panel sheet", h("h1", "big", "カチヌキ"), h("p", "", `${FACE[l.who]} は6人を動かなくした。約束どおり、胴元が鎖を外す。やり直しは${l.tries}回。`), h("h2", "", CAST[l.who].title), h("p", "", ["モズは鎖を銛に結び直し、最初に胴元の船を探しに出る。", "ゴズは外した鎖を肩に掛け、店へ戻る。明日の仕込みがある。", "イタチが階段を上がるころ、胴元の財布はもう空だった。", "ヨミは6人分の寸法を手帳に書き、棺を注文する。"][l.who]), menu.el), 12, "r", 1)), (p) => menu.press(p)); }
  pause() {
    this.paused = true; this.hud.quiet = true; const k = this.kind, tr = this.train, list: Item[] = [{ id: "resume", big: "モドル", text: "続ける", go: () => this.resume() }], side = h("div", "#side");
    if (tr) list.push(
      { id: "dummy", text: "相手の動き", val: () => DUMMY[tr.dummy], turn: (d) => { let i = tr.dummy; do i = wrap(i + d, DUMMY.length); while (i === 6 && !tr.tape.length); tr.setDummy(i); } }, { id: "level", text: "CPU の強さ", val: () => STYLES[tr.level].name, turn: (d) => { tr.level = wrap(tr.level + d, 5); if (tr.dummy === 5) tr.setDummy(5); } },
      { id: "record", text: "自分で相手を動かして記録する", go: () => { this.resume(); tr.recording = false; tr.record(); } }, { id: "keep", text: "CPU の直前10秒を繰り返させる", go: () => { if (tr.keepCpu()) this.resume(); } }, { id: "gap", text: "始まりの間合い", val: () => GAPS[tr.gap], turn: (d) => { tr.gap = wrap(tr.gap + d, 3); tr.reset(); } }, { id: "taut", text: "鎖の張り", val: () => (tr.taut ? "いつも赤い" : "試合と同じ"), turn: () => { tr.taut = !tr.taut; } }, { id: "heal", text: "体力", val: () => (tr.heal ? "自動で戻す" : "減ったまま"), turn: () => { tr.heal = !tr.heal; } }, { id: "boxes", text: "当たり判定", val: () => (this.scene.boxes ? "表示" : "隠す"), turn: () => { this.scene.boxes = !this.scene.boxes; } }, { id: "reset", text: "位置を戻す", go: () => { tr.reset(); this.resume(); } }, { id: "editor", text: "技の数値と判定を変える", go: () => this.editor() });
    if (k === "replay") list.push({ id: "speed", text: "速さ", val: () => `${this.speed}倍`, turn: (d) => { this.speed = Math.max(1, Math.min(8, d > 0 ? this.speed * 2 : this.speed / 2)); } }); if (k === "cpu" || k === "versus" || k === "ladder") list.push({ id: "restart", text: "最初からやり直す", go: () => this.after?.() }); if (k === "cpu" || k === "versus" || k === "train") list.push({ id: "change", text: "人を選び直す", go: () => this.choose(k) }); list.push({ id: "title", text: "題字へ戻る", go: () => this.title() });
    let who: 0 | 1 = 0; const sheet = () => { const c = this.match!.setup.chars[who], cast = CAST[c]; side.replaceChildren(h("h2", "big", FACE[c]), h("table", "", h("tr", "", ...["入力", "技", "発生", "持続", "硬直", "ガード時", "使いどころ"].map((x, i) => h("th", i > 1 && i < 6 ? "n" : "", x))), ...SLOTS.map((s, i) => { const m = cast.moves[i], hit = m.dmg > 0 && m.level !== "throw"; return h("tr", "", h("td", "", COMMAND[s]), h("td", "", m.name), h("td", "n", m.s), h("td", "n", m.a), h("td", "n", m.r), h("td", "n", hit ? (m.onBlock > 0 ? "+" : "") + m.onBlock : "－"), h("td", "", SPECIAL_NOTE[c][s] ?? MOVE_NOTE[s])); }))); }; sheet();
    const menu = this.menu(list, undefined, "menu compact"), el = h("div", "", carve(h("div", "#stop.sheet", h("h1", "big", tr ? "ケイコ" : "トメル"), menu.el, h("p", "", " "), h("p", "", "Tab で技表の人を切り替える")), 41, "r", 0.8), side); el.style.inset = "0"; el.style.background = "rgb(10 8 8 / .82)"; const key = (e: KeyboardEvent) => { if (e.code === "Tab") { e.preventDefault(); who = (1 - who) as 0 | 1; sheet(); } }; addEventListener("keydown", key); const swap = h("div"); swap.style.display = "none"; el.append(swap);
    this.mount(el, (p) => { if (!el.isConnected) return; if (p.pause && !p.ok) { this.resume(); return; } if (p.back) { this.audio.ui("back"); this.resume(); return; } menu.press(p); }); new MutationObserver((_, o) => { if (!el.isConnected) { removeEventListener("keydown", key); o.disconnect(); } }).observe(this.ui, { childList: true });
  }
  resume() { this.unmount(); this.hud.quiet = false; this.paused = false; this.edit = null; this.input.settle(); }
  trainPanels() { this.add(carve(h("div", "#train.sheet"), 51)); this.add(carve(h("div", "#keys.sheet", ...[["1", "位置を戻す"], ["2", "判定の表示"], ["3", "記録の開始・終了"], ["4", "記録を再生"], ["5", "止める・動かす"], ["6", "1コマ送る"]].map(([k, t]) => h("div", "", h("b", "", k), t)), h("div", "", h("b", "", "Esc"), " 相手の動きなど")), 52)); addEventListener("keydown", this.trainKey); this.readout(); }
  trainKey = (e: KeyboardEvent) => { const t = this.train; if (!t) { removeEventListener("keydown", this.trainKey); return; } if (this.screen || e.repeat) return; if (e.code === "Digit1") t.reset(); if (e.code === "Digit2") this.scene.boxes = !this.scene.boxes; if (e.code === "Digit3") t.record(); if (e.code === "Digit4" && t.tape.length) t.setDummy(6); if (e.code === "Digit5") t.frozen = !t.frozen; if (e.code === "Digit6") { t.frozen = true; t.once = true; } this.readout(true); };
  readout(force = false) {
    const t = this.train; if (!t || (!force && this.ticks % 4)) return; const e = document.querySelector("#train"); if (!e) return; const r = t.reading, sg = (n: number) => (n > 0 ? "+" : "") + n, row = (a: string, b: string) => h("tr", "", h("td", "", a), h("td", "", b));
    const state = t.recording ? `記録中 ${(t.tape.length / 60).toFixed(1)}秒　もう一度 3 で終わる` : `相手: ${DUMMY[t.dummy]}${t.dummy === 5 ? "（" + STYLES[t.level].name + "）" : ""}${t.frozen ? "　停止中" : ""}`;
    e.replaceChildren(h("div", "note", state), ...(r ? [h("h2", "big", ""), h("div", "", `${COMMAND[SLOTS[SLOTS.indexOf(r.slot as "5A")]]}　${r.name}`), h("table", "", row("発生 / 持続 / 硬直", `${r.s} / ${r.a} / ${r.r}`), row("実測の発生 / 持続", `${r.realS || "－"} / ${r.realA || "－"}`), row("ヒット時 / ガード時", `${sg(r.onHit)} / ${sg(r.onBlock)}`), row("実測の有利", r.adv === null ? "－" : `${sg(r.adv)}　${r.via}`), row("威力", r.dmg ? String(r.dmg) : "－"))] : [h("div", "note", "技を出すと、ここに数値が出る。")]), h("div", "note", superReady(t.w, t.w.p[0]) ? "鎖が赤く張っている。超必殺が出せる" : "鎖がゆるい。超必殺は出せない"));
  }
  editor() {
    const tr = this.train!, ch = tr.w.p[0].ch; this.edit = { slot: 2, knob: 0 }; this.scene.boxes = true; const ed = this.edit, at = () => CAST[ch].moves[ed.slot], view = () => { pose(tr.w, ed.slot, at().s); for (let i = 0; i < 4; i++) this.scene.advance(tr.w); }, items: Item[] = [{ id: "slot", text: "技", val: () => `${COMMAND[SLOTS[ed.slot]]} ${at().name}`, turn: (d) => { do ed.slot = wrap(ed.slot + d, SLOTS.length); while (at().dmg === 0); view(); } }, ...KNOBS.map((k): Item => ({ id: "k-" + k.name, text: k.name, val: () => String(k.get(at())), turn: (d) => { k.set(at(), k.get(at()) + d); view(); } })), { id: "export", text: "変えた数値を書き出す", go: () => { area.value = exportMoves(ch); area.style.display = "block"; area.focus(); area.select(); void navigator.clipboard?.writeText(area.value).catch(() => {}); } }, { id: "undo", text: "すべて元に戻す", go: () => { restoreCast(); view(); menu.paint(); } }, { id: "done", text: "この数値で試す", go: () => { tr.reset(); this.resume(); } }];
    const area = document.createElement("textarea"); area.style.display = "none"; const menu = this.menu(items, undefined, "menu compact"), el = h("div", "", carve(h("div", "#stop.sheet", h("h1", "big", FACE[ch]), menu.el, area), 41, "r", 0.96)); el.style.inset = "0"; view(); this.scene.shot = { x: tr.w.p[0].x / U - 60, y: 150, w: 760 };
    this.mount(el, (p) => { if (document.activeElement === area) { if (p.back) area.blur(); return; } if (p.back) { this.scene.shot = null; tr.reset(); this.resume(); return; } menu.press(p); this.scene.shot = this.screen?.el === el ? this.scene.shot : null; });
  }
  teach(i: number) {
    this.leave(); this.kind = "teach"; this.lesson = i; if (i >= LESSONS.length) { this.save.taught = true; store(this.save); this.kind = "cpu"; this.pick = { chars: [0, 1], skins: [0, 0], stage: 0, level: 0 }; this.fight("cpu", { chars: [0, 1], skins: [0, 0], stage: 0 }, 0); return; }
    const m = new Match({ chars: [LESSONS[i].who ?? 0, 3], skins: [0, 0], stage: 0 }); this.enter(m); m.w.phase = PHASE.FIGHT; m.w.phaseT = 60; this.hud.single = true; this.drill = new Drill(LESSONS[i], m.w); this.scene.reset(m.w, m.setup.skins); this.taskPanel(); this.after = () => this.teach(i);
  }
  taskPanel() { document.querySelector("#task")?.remove(); const l = LESSONS[this.lesson], b = this.save.keys[0], key = (a: Action) => keyName(b[a][0]); const pips = h("div", "pips", ...Array.from({ length: l.need }, (_, i) => h("i", i < this.drill!.pips ? "on" : ""))); this.add(carve(h("div", "#task.sheet", h("h2", "big", `${this.lesson + 1}/${LESSONS.length} ${l.title}`), h("p", "", l.text), h("div", "do", h("b", "", l.order), pips, h("span", "", `強 ${key("B")}　鎖 ${key("E")}　必殺 ${key("C")}　移動 ${key("L")}${key("D")}${key("R")}`))), 61)); }
  teachTick() {
    const d = this.drill!; if (d.tick(this.match!.w)) { this.audio.ui("good"); this.taskPanel(); const t = document.querySelector("#task .do b"); if (d.done && t) t.textContent = "できた"; } else if (d.done > 90) this.teach(this.lesson + 1);
  }
  watch(r: Replay | undefined) { if (!r) return; this.leave(); this.kind = "replay"; this.enter(Match.from(r)); this.add(carve(h("div", "call sheet", `再生　${r.label}`), 71)).style.cssText += "left:50%;transform:translateX(-50%);top:8.6rem"; this.after = () => this.watch(r); }
  list(title: string, menu: Menu, doc: HTMLElement | null, back: () => void, foot: HTMLElement) { this.mount(h("div", "#list", h("div", "panel sheet", h("div", "body", menu.el, doc)), carve(h("div", "head slab big", title), 4, "r"), foot), (p) => { if (p.back) { this.audio.ui("back"); back(); } else menu.press(p); }); }
  replays() { this.leave(); const v = dataVersion(), items: Item[] = this.save.replays.map((r, i) => ({ id: "r" + i, text: `${new Date(r.when).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}　${r.label}　${FACE[r.chars[0]]} 対 ${FACE[r.chars[1]]}　${r.result === 2 ? "引き分け" : FACE[r.chars[r.result]] + "の勝ち"}${r.v === v ? "" : "（技の数値が変わったため再生できない）"}`, off: r.v !== v, go: () => this.watch(r) })); items.push({ id: "title", text: "題字へ戻る", go: () => this.title() }); this.list("サイセイ", this.menu(items, undefined, "menu compact"), this.save.replays.length ? null : h("p", "doc", "まだ記録がない。CPU戦、勝ち抜き、2人対戦を終えると、新しい順に16試合まで残る。"), () => this.title(), this.foot(["↑↓", "選ぶ"], ["弱 / Enter", "見る"], ["強 / Esc", "戻る"])); }
  settings() {
    this.leave(); const s = this.save, keep = () => { store(s); this.applySettings(); }, doc = h("div", "doc two", h("h3", "", "基本"), h("table", "", ...[["移動", "方向"], ["ダッシュ", "前へ2回、後ろへ2回"], ["ガード", "後ろへ入れる。下段はしゃがみながら"], ["投げ", "弱＋強。投げ抜けも同じ"], ["必殺技", "必殺、または 方向＋必殺"], ["超必殺", "鎖が赤く張ったら 必殺＋鎖"], ["鎖", "鎖で引く、前＋鎖で遠くを打つ、下＋鎖で波を走らせる、後ろ＋鎖で巻き取る。空中で鎖を押すと、相手の頭上へ渡る。後ろ＋弱＋強で鎖ごと振り回す。ガードした直後に鎖を押すと、踏み込んで打ってきた相手を引き倒せる（足を止めて打つ弱には効かず、硬直が7フレーム延びる）"]].map(([a, b]) => h("tr", "", h("td", "", a), h("td", "", b)))), h("div", "whole", h("h3", "", "いまの割り当て"), h("table", "", h("tr", "", h("td", "", ""), h("td", "", "1P"), h("td", "", "2P"), h("td", "", "パッド")), ...ACTIONS.map((a) => h("tr", "", h("td", "", ACTION_NAME[a]), h("td", "", s.keys[0][a].map(keyName).join(" ")), h("td", "", s.keys[1][a].map(keyName).join(" ")), h("td", "", s.pads[0][a].map(padName).join(" ")))))), h("h3", "", "同時押しと先行入力"), h("p", "", "同時押しは4フレームまでのずれを認める。ボタンは7フレーム先まで受け付ける。左右を同時に押すと入力なし、上下を同時に押すと上になる。"));
    const vol = (k: "sfx" | "music", t: string): Item => ({ id: k, text: t, val: () => String(s[k]), turn: (d) => { s[k] = Math.max(0, Math.min(10, s[k] + d)); keep(); } }), res = [0, 720, 1080, 1440, 2160];
    this.list("シタク", this.menu([vol("sfx", "効果音"), vol("music", "音楽"), { id: "shake", text: "画面の揺れ", val: () => (s.reduce ? "なし" : "あり"), turn: () => { s.reduce = !s.reduce; keep(); } }, { id: "scale", text: "描画の細かさ", val: () => (s.scale ? `${s.scale}p` : "画面に合わせる"), turn: (d) => { s.scale = res[wrap(res.indexOf(s.scale) + d, res.length)]; keep(); } }, { id: "p1", text: "1P のボタンを変える", go: () => this.binds(0) }, { id: "p2", text: "2P のボタンを変える", go: () => this.binds(1) }, { id: "title", text: "題字へ戻る", go: () => this.title() }], undefined, "menu compact"), doc, () => this.title(), this.foot(["↑↓", "選ぶ"], ["←→", "変える"], ["強 / Esc", "戻る"]));
  }
  binds(i: 0 | 1) {
    const s = this.save, pads = this.input.list(), choices = ["auto", "off", ...pads.map((p) => p.index)] as (number | "auto" | "off")[], doc = h("div", "doc", h("p", "", "行を選んで決定し、割り当てたいキーかボタンを押す。ゲームパッドとアーケードスティックは、つないでどれかのボタンを一度押すと認識される。"), h("p", "", pads.length ? "つながっているもの: " + pads.map((p) => p.id).join("、") : "いまはパッドもスティックもつながっていない。"));
    const show = (a: Action) => `${s.keys[i][a].map(keyName).join(" ")}　／　パッド ${s.pads[i][a].map(padName).join(" ")}`, items: Item[] = [{ id: "pad", text: "使うパッド", val: () => { const c = s.choice[i]; return c === "auto" ? "自動" : c === "off" ? "使わない" : `${c + 1}番`; }, turn: (d) => { s.choice[i] = choices[wrap(choices.indexOf(s.choice[i]) + d, choices.length)]; store(s); } }];
    for (const a of ACTIONS) { let wait = false; const it: Item = { id: "b" + a, text: ACTION_NAME[a], val: () => (wait ? "押す…" : show(a)), go: () => { wait = true; menu.paint(); this.input.capture = (code, pad) => { wait = false; const set = pad < 0 ? s.keys[i] : s.pads[i]; for (const o of ACTIONS) { set[o] = set[o].filter((c) => c !== code); if (pad < 0) s.keys[1 - i][o] = s.keys[1 - i][o].filter((c) => c !== code); } set[a] = [code]; store(s); this.input.settle(); menu.paint(); }; } }; items.push(it); }
    items.push({ id: "default", text: "最初の割り当てに戻す", go: () => { s.keys[i] = structuredClone(DEFAULT_KEYS[i]); s.pads[i] = structuredClone(DEFAULT_PAD); store(s); menu.paint(); } }, { id: "back", text: "戻る", go: () => this.settings() }); const menu = this.menu(items, undefined, "menu compact"); this.list(i ? "2P" : "1P", menu, doc, () => this.settings(), this.foot(["弱 / Enter", "変える"], ["強 / Esc", "戻る"]));
  }
  measure() {
    this.leave(); this.kind = "measure"; const m = new Match({ chars: [0, 1], skins: [0, 0], stage: 0 }); m.cpus = [createCpu(0, 5, STYLES[4]), createCpu(1, 6, STYLES[4])]; this.enter(m); this.warm = rehearse([0, 1], 4); this.probe = { t: [], cpu: [], end: performance.now() + 12500, size: this.target(), lat: [] }; this.add(carve(h("div", "#meas.sheet", h("h2", "big", "ハカル"), h("p", "", "1440p で12秒間、胴元どうしの試合を描いて測る。そのあいだに好きなキーを何度か押すと、入力の遅れも測る。")), 81));
    const key = (e: KeyboardEvent) => { if (!this.probe) { removeEventListener("keydown", key); return; } const t0 = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame((t) => this.probe?.lat.push(t - t0))); }; addEventListener("keydown", key);
  }
  sample(dt: number, cpu: number) {
    const p = this.probe!; p.t.push(dt); p.cpu.push(cpu); if (this.match?.over) { const m = new Match(this.match.setup); m.cpus = [createCpu(0, 7, STYLES[4]), createCpu(1, 8, STYLES[4])]; const c = this.calls; this.enter(m); this.calls = c; } if (performance.now() < p.end) return;
    const t = p.t.slice(Math.min(30, p.t.length >> 2)).sort((a, b) => a - b), sum = t.reduce((a, b) => a + b, 0), at = (q: number) => t[Math.min(t.length - 1, Math.floor(t.length * q))], hz = 1000 / at(0.5), slow = t.filter((x) => x > at(0.5) * 1.5).length, c = [...p.cpu].sort((a, b) => a - b), g = this.gpu.gl; g.finish(); const s0 = performance.now(); for (let i = 0; i < 20; i++) { this.scene.render(this.world, 2560, 1440); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } const full = (performance.now() - s0) / 20; const info = g.getExtension("WEBGL_debug_renderer_info"), lat = p.lat.sort((a, b) => a - b);
    const rows: [string, string][] = [["平均", `${(1000 * t.length / sum).toFixed(1)} fps`], ["遅いほうから1%", `${(1000 / at(0.99)).toFixed(1)} fps`], ["画面の更新", `約${hz.toFixed(0)} Hz`], ["落ちたフレーム", `${slow} / ${t.length}`], ["計算と描画命令（中央値）", `${c[c.length >> 1].toFixed(2)} ms`], ["1枚を描き終えるまで", `${full.toFixed(2)} ms`], ["入力から表示の更新まで", lat.length ? `${lat[lat.length >> 1].toFixed(1)} ms（${(lat[lat.length >> 1] / at(0.5)).toFixed(1)} フレーム、${lat.length}回）` : "キーが押されなかった"], ["描いた大きさ", "2560×1440"], ["GPU", String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER))]], text = rows.map(([a, b]) => `${a}: ${b}`).join("\n");
    const ok = 1000 * t.length / sum >= 59 && at(0.99) < 20; this.probe = null; this.paused = true; for (const e of this.extra) e.remove(); const menu = this.menu([{ id: "copy", text: "結果を写す", go: () => { void navigator.clipboard?.writeText(text).catch(() => {}); } }, { id: "again", text: "もう一度測る", go: () => this.measure() }, { id: "title", text: "題字へ戻る", go: () => this.title() }], undefined, "menu compact"); this.mount(carve(h("div", "#meas.sheet", h("h2", "big", ok ? "60 タモツ" : "60 ニ トドカズ"), h("table", "", ...rows.map(([a, b]) => h("tr", "", h("td", "", a), h("td", "", b)))), menu.el), 81), (q) => { if (q.back) this.title(); else menu.press(q); });
  }
}
await setup();
const bar = h("div", "links"), note = h("p", "", "鎖をつないでいる"), wait = h("div", "#wait", h("h1", "big", "ガルヴェンド"), bar, note); document.querySelector("#ui")!.append(wait); const links = Array.from({ length: 12 }, () => { const e = h("i"); bar.append(e); return e; }); let got = 0; const mark = (n: number) => { got += n; links.forEach((e, i) => { e.className = i < got ? "on" : ""; }); };
const gpu = new Gpu(document.querySelector("canvas")!), [shelf, ...raws] = await Promise.all([stock("./body/"), ...[0, 1, 2, 3].map(async (i) => { const b = await body(`./body/${i}.bin`); mark(2); return b; })] as const).catch((e: unknown) => { note.textContent = "読み込めなかった。再読み込みする。"; throw e; }); const bodies: Cast3[] = []; for (const r of raws) { await new Promise((ok) => setTimeout(ok)); bodies.push(dress(gpu, r)); mark(1); }
const app = new App(gpu, bodies, shelf); wait.remove(); app.start(); (globalThis as unknown as { garvendo: unknown }).garvendo = { app, hash: () => hashWorld(app.world), IN, totalOf, measure, createCpu, STYLES, superReady };
