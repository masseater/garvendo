import { ACTS, HP, W, clone, step, type Act, type Mode, type World } from "./core.ts";
export const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const OPP: Act[] = ["back", "crouch", "light", "heavy", "low", "fwd", "air", "throw", "sys"];
export const scores = (w: World, me: 0 | 1, r: () => number, sims: Mode, H = 46): { a: Act; v: number }[] => {
  const opps = [0, 0, 0, 0].map(() => [OPP[(r() * 9) | 0], OPP[(r() * 9) | 0]]);
  return ACTS.map((a) => {
    const vals: number[] = [];
    for (const [o1, o2] of opps) {
      const c = clone(w); c.mode = sims;
      const h0 = c.p[me].hp, g0 = c.p[1 - me].hp;
      for (let k = 0; k < H; k++) {
        const mine: Act = k < 14 ? a : a === "air" ? "air" : "back", oth = k < 16 ? o1 : o2;
        if (me === 0) step(c, mine, oth); else step(c, oth, mine);
      }
      const d = Math.abs(c.p[0].x - c.p[1].x), cor = Math.min(c.p[me].x, W - c.p[me].x) < 80 ? -8 : 0;
      vals.push((g0 - c.p[1 - me].hp) - (h0 - c.p[me].hp) * 1.05 + cor - Math.abs(d - 130) * 0.05);
    }
    return { a, v: vals.reduce((x, y) => x + y, 0) / vals.length + r() * 6 };
  });
};
export const pick = (s: { a: Act; v: number }[]) => s.reduce((b, c) => (c.v > b.v ? c : b));
export const makeAI = (me: 0 | 1, seed: number, sims: Mode) => {
  const r = rng(seed); let cur: Act = "idle", hold = 0;
  return (w: World): Act => { if (--hold <= 0) { cur = pick(scores(w, me, r, sims)).a; hold = 9 + ((r() * 7) | 0); } return cur; };
};
export const situation = (w: World, me: 0 | 1): string => {
  const f = w.p[me], o = w.p[1 - me];
  if (o.hp - f.hp > HP * 0.3) return "comeback";
  if (f.st === "block" || f.st === "hit" || (o.st === "atk" && Math.abs(o.x - f.x) < 150)) return "defense";
  if (o.st === "block" || o.st === "hit" || Math.min(o.x, W - o.x) < 90) return "offense";
  return "neutral";
};
