import { CAST } from "../sim/cast.ts";
import { IN, S, type World } from "../sim/types.ts";
import { ROPE, U } from "../tuning.ts";
export type Lesson = { title: string; text: string; order: string; need: number; set: (w: World) => void; foe: (w: World, t: number) => number; hit: (w: World) => boolean };
const flag = { flew: 0, bounced: false };
const put = (w: World, a: number, b: number) => { w.p[0].x = a * U; w.p[1].x = b * U; w.rope = ROPE.rest; w.hot = 0; w.cut = 0; w.pin = 0; for (const p of w.p) { p.hp = CAST[p.ch].hp; p.setT = 0; p.drag = 0; p.waveV = 0; } flag.flew = 0; flag.bounced = false; };
const still = () => 0;
const mine = (w: World, k: string, ...notes: string[]) => w.ev.some((e) => e.k === k && e.who === 0 && (!notes.length || notes.includes(e.note)));
export const LESSONS: Lesson[] = [
  { title: "ヒク", text: "2人は1本の縄でつながっている。跳ぶ、踏み込む、大きな技を振る。そのあいだは足を踏ん張れず、体が黄色く縁取られる。そこを引けば、遠い相手は手元へ飛んでくる。近い相手は頭の上を越えて、後ろへ飛んでいく。", order: "相手が黄色く光ったら、縄で引く", need: 2, set: (w) => put(w, 680, 1010), foe: (w, t) => (w.p[1].st === S.FREE && t % 80 < 4 ? IN.U : 0), hit: (w) => mine(w, "tug", "haul") },
  { title: "トビコム", text: "踏ん張って立っている相手は動かない。引くと、自分のほうが飛んでいく。着く寸前に打撃を出せば、そのまま攻め込める。飛んでいるあいだはガードできない。", order: "縄で引いて飛び込み、強を当てる", need: 2, set: (w) => put(w, 670, 1030), foe: still, hit: (w) => { if (mine(w, "tug", "self")) flag.flew = 60; else if (flag.flew > 0) flag.flew--; const ok = flag.flew > 0 && mine(w, "hit"); if (ok) flag.flew = 0; return ok; } },
  { title: "ヒキカエス", text: "踏み込んで打ってきた相手も、足を踏ん張れていない。ガードした直後に引けば、こちらの番になる。足を止めて打つ弱い技を引いても動かず、自分の硬直が延びる。", order: "後ろへ入れてガードし、受けた瞬間に縄", need: 2, set: (w) => put(w, 700, 890), foe: (w, t) => (w.p[1].st !== S.FREE ? 0 : w.p[1].x - w.p[0].x > 200 * U ? IN.L : t % 70 < 3 ? IN.B : 0), hit: (w) => mine(w, "tug", "guard") },
  { title: "ハネカエル", text: "縄より遠くへは飛べない。強く飛ばされた相手は、縄の端で跳ね返って戻ってくる。引いて後ろへ投げ飛ばした相手も、同じように戻ってくる。そこを打てば、連続技が続く。", order: "強から必殺で飛ばし、跳ね返ったら縄で引く", need: 1, set: (w) => put(w, 730, 900), foe: still, hit: (w) => { if (mine(w, "hit") && w.p[0].combo === 1) flag.bounced = false; if (w.ev.some((e) => e.k === "snap")) flag.bounced = true; return flag.bounced && w.p[0].combo >= 3 && mine(w, "hit"); } },
  { title: "ハリツメル", text: "縄がぴんと張ったままになると、赤くなる。赤いあいだは、どちらも超必殺を出せる。縄を伝うので、離れていても届く。後ろ＋縄で巻き取るか、下がって張る。撃つと縄は切れ、4秒でつなぎ直される。", order: "縄が赤くなったら、必殺＋縄を同時に押す", need: 1, set: (w) => put(w, 680, 1040), foe: still, hit: (w) => mine(w, "hit") && w.p[0].mv === 12 },
];
