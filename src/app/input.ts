import { IN } from "../sim/types.ts";
export type Action = "U" | "D" | "L" | "R" | "A" | "B" | "C" | "E" | "T" | "S" | "P";
export const ACTIONS: Action[] = ["U", "D", "L", "R", "A", "B", "C", "E", "T", "S", "P"];
export const ACTION_NAME: Record<Action, string> = { U: "上", D: "下", L: "左", R: "右", A: "弱", B: "強", C: "必殺", E: "灯", T: "投げ（弱＋強）", S: "超必殺（必殺＋灯）", P: "一時停止" };
export type Binds = Record<Action, string[]>;
const BIT: Partial<Record<Action, number>> = { U: IN.U, D: IN.D, L: IN.L, R: IN.R, A: IN.A, B: IN.B, C: IN.C, E: IN.E, T: IN.A | IN.B, S: IN.C | IN.E };
export const DEFAULT_KEYS: [Binds, Binds] = [
  { U: ["KeyW"], D: ["KeyS"], L: ["KeyA"], R: ["KeyD"], A: ["KeyF"], B: ["KeyG"], C: ["KeyH"], E: ["KeyJ"], T: ["KeyR"], S: ["KeyT"], P: ["Escape"] },
  { U: ["ArrowUp"], D: ["ArrowDown"], L: ["ArrowLeft"], R: ["ArrowRight"], A: ["Numpad1", "Comma"], B: ["Numpad2", "Period"], C: ["Numpad3", "Slash"], E: ["Numpad5", "Semicolon"], T: ["Numpad4", "KeyL"], S: ["Numpad6", "Quote"], P: ["Backspace"] },
];
export const DEFAULT_PAD: Binds = { U: ["12"], D: ["13"], L: ["14"], R: ["15"], A: ["2"], B: ["3"], C: ["0"], E: ["1"], T: ["5"], S: ["7"], P: ["9"] };
export type PadChoice = "auto" | "off" | number;
export class Input {
  down = new Set<string>(); taps = new Map<string, number>(); keys: [Binds, Binds] = structuredClone(DEFAULT_KEYS); pads: [Binds, Binds] = [structuredClone(DEFAULT_PAD), structuredClone(DEFAULT_PAD)]; choice: [PadChoice, PadChoice] = ["auto", "auto"];
  stamp = 0; solo = true; private last = [0, 0]; private held = 0; private menuPrev = 0; private queue: string[] = []; capture: ((code: string, pad: number) => void) | null = null; private padPrev = new Map<number, Set<string>>();
  constructor(target: Window) {
    target.addEventListener("keydown", (e) => {
      if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(e.code, -1); return; }
      const t = e.target as HTMLElement | null; if (t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && !["range", "checkbox"].includes((t as HTMLInputElement).type)))) return;
      if (this.known(e.code) || ["Enter", "Space", "Tab"].includes(e.code)) { if (e.code !== "Tab" && !e.ctrlKey && !e.metaKey) e.preventDefault(); }
      if (e.repeat) return; this.down.add(e.code); this.taps.set(e.code, 1); this.queue.push(e.code); this.stamp = e.timeStamp;
    });
    target.addEventListener("keyup", (e) => { this.down.delete(e.code); });
    target.addEventListener("blur", () => { this.down.clear(); this.taps.clear(); });
  }
  known(code: string) { return this.keys.some((b) => ACTIONS.some((a) => b[a].includes(code))); }
  list(): Gamepad[] { return [...navigator.getGamepads()].filter((p): p is Gamepad => !!p?.connected); }
  padFor(i: number): Gamepad | null { const all = this.list(), c = this.choice[i]; if (c === "off") return null; if (c === "auto") { const free = all.filter((p) => !this.choice.some((q, k) => k !== i && q === p.index)); return free[this.solo ? 0 : i] ?? null; } return all.find((p) => p.index === c) ?? null; }
  static codes(p: Gamepad): Set<string> {
    const o = new Set<string>(); p.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.45) o.add(String(i)); });
    const [x = 0, y = 0] = p.axes; if (x < -0.45) o.add("14"); if (x > 0.45) o.add("15"); if (y < -0.5) o.add("12"); if (y > 0.5) o.add("13");
    if (p.mapping !== "standard" && p.axes.length >= 10) { const h = p.axes[9]; if (h >= -1.05 && h <= 1.05) { const k = Math.round((h + 1) * 3.5); if ([7, 0, 1].includes(k)) o.add("12"); if ([1, 2, 3].includes(k)) o.add("15"); if ([3, 4, 5].includes(k)) o.add("13"); if ([5, 6, 7].includes(k)) o.add("14"); } }
    return o;
  }
  private bits(i: number) {
    let v = 0; const k = this.keys[i]; for (const a of ACTIONS) if (k[a].some((c) => this.down.has(c) || this.taps.has(c))) v |= a === "P" ? 256 : BIT[a]!;
    const p = this.padFor(i); if (p) { const c = Input.codes(p), b = this.pads[i]; for (const a of ACTIONS) if (b[a].some((q) => c.has(q))) v |= a === "P" ? 256 : BIT[a]!; }
    return v;
  }
  poll() {
    if (this.capture) for (const p of this.list()) { const c = Input.codes(p), old = this.padPrev.get(p.index) ?? c; for (const q of c) if (!old.has(q)) { const f = this.capture; this.capture = null; f?.(q, p.index); break; } this.padPrev.set(p.index, c); } else this.padPrev.clear();
  }
  read(): [number, number] {
    const one = this.bits(0), two = this.bits(1); this.taps.clear();
    let a = one, b = two; if (this.solo) { a = one | two; b = 0; }
    this.last = [a, b]; return [a & 255, b & 255];
  }
  pausePressed = false;
  get raw() { return this.last; }
  menu(): { x: number; y: number; ok: boolean; back: boolean; pause: boolean } {
    const v = this.bits(0) | this.bits(1), pads = this.list().some((p) => Input.codes(p).has("0") || Input.codes(p).has("9")) ? 512 : 0, padB = this.list().some((p) => Input.codes(p).has("1")) ? 1024 : 0;
    const q = this.queue; this.queue = []; const now = v | pads | padB, hit = now & ~this.menuPrev; this.menuPrev = now;
    const dirs = v & 15; this.held = dirs ? this.held + 1 : 0; const rep = this.held > 22 && this.held % 6 === 0; const d = rep ? dirs : hit & 15;
    return { x: d & IN.R ? 1 : d & IN.L ? -1 : 0, y: d & IN.D ? 1 : d & IN.U ? -1 : 0, ok: !!(hit & 512) || !!(hit & IN.A) || q.includes("Enter") || q.includes("Space"), back: !!(hit & 1024) || !!(hit & IN.B && !(hit & IN.A)) || q.includes("Escape") || q.includes("Backspace"), pause: !!(hit & 256) || q.includes("Escape") };
  }
  settle() { this.menuPrev = 0xffff; this.queue = []; this.held = 0; this.taps.clear(); }
}
export const keyName = (c: string) => { const m: Record<string, string> = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", Escape: "Esc", Backspace: "BS", Space: "空白" }; return m[c] ?? c.replace(/^Key|^Digit/, "").replace("Numpad", "Num"); };
export const padName = (c: string) => ({ "0": "A/×", "1": "B/○", "2": "X/□", "3": "Y/△", "4": "L1", "5": "R1", "6": "L2", "7": "R2", "8": "Select", "9": "Start", "10": "L3", "11": "R3", "12": "上", "13": "下", "14": "左", "15": "右" })[c] ?? "B" + c;
