import { CAST } from "../sim/cast.ts";
import { IN, S, type World } from "../sim/types.ts";
import { ROPE, U } from "../tuning.ts";
export type Lesson = { who?: number; title: string; text: string; order: string; need: number; set: (w: World) => void; foe: (w: World, t: number) => number; hit: (w: World) => boolean; again?: (gap: number) => boolean };
const flag = { flew: 0, bounced: false };
const put = (w: World, a: number, b: number) => { w.p[0].x = a * U; w.p[1].x = b * U; w.rope = ROPE.rest; w.hot = 0; w.cut = 0; w.pin = 0; for (const p of w.p) { p.hp = CAST[p.ch].hp; p.setT = 0; p.drag = 0; p.waveV = 0; } flag.flew = 0; flag.bounced = false; };
const still = () => 0;
const mine = (w: World, k: string, ...notes: string[]) => w.ev.some((e) => e.k === k && e.who === 0 && (!notes.length || notes.includes(e.note)));
export const LESSONS: Lesson[] = [
  { title: "ヒク", text: "2人は1本の鎖でつながっている。跳ぶ、踏み込む、大きな技を振る。そのあいだは足を踏ん張れず、体が黄色く縁取られる。そこを引けば、相手は頭の上を越えて、後ろへ飛んでいく。", order: "相手が黄色く光ったら、鎖で引く", need: 2, set: (w) => put(w, 1100, 1470), foe: (w, t) => (w.p[1].st === S.FREE && t % 80 < 4 ? IN.U : 0), hit: (w) => mine(w, "tug", "haul") },
  { title: "トビコム", text: "踏ん張って立っている相手は動かない。引くと、自分のほうが飛んでいく。着く寸前に打撃を出せば、そのまま攻め込める。飛んでいるあいだはガードできない。", order: "鎖で引いて飛び込み、強を当てる", need: 2, set: (w) => put(w, 1080, 1500), foe: still, hit: (w) => { if (mine(w, "tug", "self")) flag.flew = 60; else if (flag.flew > 0) flag.flew--; const ok = flag.flew > 0 && mine(w, "hit"); if (ok) flag.flew = 0; return ok; }, again: (gap) => gap < 280 },
  { title: "ヒキカエス", text: "踏み込んで打ってきた相手も、足を踏ん張れていない。ガードした直後に引けば、こちらの番になる。足を止めて打つ弱い技を引いても動かず、自分の硬直が延びる。", order: "後ろへ入れてガードし、受けた瞬間に鎖", need: 2, set: (w) => put(w, 1200, 1390), foe: (w, t) => (w.p[1].st !== S.FREE ? 0 : Math.abs(w.p[1].x - w.p[0].x) > 125 * U ? (w.p[1].face > 0 ? IN.R : IN.L) : t % 70 < 3 ? IN.B : 0), hit: (w) => mine(w, "tug", "guard") },
  { who: 2, title: "ハネカエル", text: "鎖より遠くへは飛べない。強く飛ばされた相手は、鎖の端で跳ね返って戻ってくる。引いて後ろへ投げ飛ばした相手も、同じように戻ってくる。そこを打てば、連続技が続く。ここではイタチを動かす。", order: "強が当たったら必殺で飛ばし、跳ね返ったら鎖で引く", need: 1, set: (w) => { put(w, 1200, 1320); w.rope = 360 * U; w.pin = 9999; }, foe: still, hit: (w) => { if (mine(w, "hit") && w.p[0].combo === 1) flag.bounced = false; if (w.ev.some((e) => e.k === "snap")) flag.bounced = true; return flag.bounced && w.p[0].combo >= 3 && mine(w, "hit"); }, again: (gap) => gap > 180 || gap < 0 },
  { title: "ハリツメル", text: "鎖がぴんと張ったままになると、赤くなる。赤いあいだは、どちらも超必殺を出せる。鎖を伝うので、離れていても届く。後ろ＋鎖で巻き取るか、下がって張る。撃つと鎖は切れ、2秒半で胴元が次の鎖をはめる。", order: "鎖が赤くなったら、必殺＋鎖を同時に押す", need: 1, set: (w) => put(w, 1080, 1480), foe: still, hit: (w) => mine(w, "hit") && w.p[0].mv === 12 },
];
export class Drill {
  pips = 0; t = 0; rest = 0; done = 0; l: Lesson;
  constructor(l: Lesson, w: World) { this.l = l; l.set(w); }
  foe(w: World) { return this.done ? 0 : this.l.foe(w, this.t); }
  tick(w: World): boolean {
    w.timer = 4500; this.t++; for (const p of w.p) p.hp = Math.max(p.hp, 150); if (this.done) { this.done++; return false; }
    if (this.l.hit(w)) { this.t = 90; this.rest = 0; if (++this.pips >= this.l.need) this.done = 1; return true; }
    this.rest = w.p.every((p) => p.st === S.FREE) && this.l.again?.((w.p[1].x - w.p[0].x) / U) ? this.rest + 1 : 0; if (this.rest > 40) { this.l.set(w); this.t = 0; this.rest = 0; } return false;
  }
}
