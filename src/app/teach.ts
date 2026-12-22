import { runner, PLANS, play, type Runner } from "../sim/cpu.ts";
import { CAST } from "../sim/cast.ts";
import { IN, S, type World } from "../sim/types.ts";
import { superReady } from "../sim/world.ts";
import { U } from "../tuning.ts";
export type Lesson = { title: string; text: string; order: string; need: number; set: (w: World) => void; foe: (w: World, t: number) => number; hit: (w: World) => boolean };
let loop: Runner | null = null;
const put = (w: World, a: number, b: number, lamp: number) => { w.p[0].x = a * U; w.p[1].x = b * U; w.lampX = lamp * U; w.lampV = 0; w.dark = 0; w.lowT = 0; for (const p of w.p) { p.hp = CAST[p.ch].hp; p.setT = 0; } loop = null; };
const still = () => 0;
export const LESSONS: Lesson[] = [
  { title: "影ハ体", text: "吊り灯がつくる影は、体と同じように当たる。灯が自分の後ろにあると、影は前へ長く伸びる。跳んでいるあいだだけは、影も床を離れて当たらない。", order: "強を振り、届かない距離から影を当てる", need: 2, set: (w) => put(w, 600, 960, 330), foe: still, hit: (w) => w.ev.some((e) => e.k === "hit" && e.who === 0 && e.via === "shadow") },
  { title: "マモル", text: "相手が灯を背にした。今度は影がこちらへ伸びてくる。影の打撃も、後ろへ入れればガードできる。ガードした直後に灯を押すと、受けた力を逃がし、灯を自分の背へ流せる。そのかわり硬直が少し延びる。", order: "後ろへ入れてガードし、受けた瞬間に灯を押す", need: 2, set: (w) => put(w, 640, 1000, 1290), foe: (w, t) => (w.p[1].st === S.FREE && t % 90 < 3 ? IN.B : 0), hit: (w) => w.ev.some((e) => e.k === "gust" && e.who === 0 && e.note === "yield") },
  { title: "フム", text: "長い影は、打たれる場所も長い。灯を背にした相手の影は足元まで来ている。体に届かなくても踏める。", order: "しゃがみながら強で、相手の影の先を踏む", need: 2, set: (w) => put(w, 640, 1000, 1290), foe: still, hit: (w) => w.ev.some((e) => e.k === "hit" && e.who === 0 && e.via === "shadow") },
  { title: "灯ヲウバウ", text: "灯は動かせる。灯だけなら下がり、前と一緒なら前へ、後ろと一緒なら自分のほうへ動く。打撃を当てても、灯は打った向きへ流れる。", order: "後ろ＋灯で、灯を自分の背へ回す", need: 1, set: (w) => { if (w.lampX > w.p[0].x - 60 * U) put(w, 860, 1180, 1120); }, foe: still, hit: (w) => w.lampX < w.p[0].x - 90 * U },
  { title: "マキカエス", text: "打たれ続けると、灯は押されて自分の背へ回る。影が相手のほうへ背丈の1.5倍伸びると体の縁に火がつき、超必殺が出せる。撃つと灯が消え、3秒のあいだ誰の影も当たらない。", order: "縁に火がついたら、必殺＋灯を同時に押す", need: 1, set: (w) => { put(w, 700, 890, 300); w.p[0].hp = 200; }, foe: (w, t) => { if (t % 100 === 40 || !loop || loop.done) loop = runner(PLANS.back); return superReady(w, w.p[0]) ? 0 : play(loop, w.p[1]); }, hit: (w) => w.ev.some((e) => e.k === "hit" && e.who === 0) && w.p[0].mv === 12 },
];
