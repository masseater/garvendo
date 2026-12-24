import type { Move, Slot } from "./types.ts";
export type Cast = {
  id: string; name: string; title: string; height: number; crouch: number; width: number; hp: number; loft: number;
  walkF: number; walkB: number; dash: number; heavy?: boolean; light?: boolean; dashT: number; back: number; backT: number; jumpV: number; jumpX: number; moves: Move[];
};
type Spec = Omit<Move, "slot">;
const build = (o: Record<Slot, Spec>): Move[] => SLOTS.map((slot) => ({ slot, ...o[slot] }));
export const SLOTS: Slot[] = ["5A", "2A", "5B", "2B", "6B", "jA", "jB", "T", "5C", "6C", "2C", "4C", "SP", "5E", "6E", "4E", "2E", "jE", "4T"];
export const slotIndex = Object.fromEntries(SLOTS.map((s, i) => [s, i])) as Record<Slot, number>;
const SPECIALS: Slot[] = ["5C", "6C", "2C", "4C", "5E", "6E", "4E", "2E", "4T"];
const tug = (name: string, special: "pull" | "wave" | "reel" | "out", s = 7, r = 14): Spec => ({ name, s, a: 2, r, box: [0, 0, 0, 0], dmg: 0, onHit: 0, onBlock: 0, level: "mid", push: 0, stop: 0, special, firm: true });
const toss = (name: string, dmg: number, reach = 92): Spec => ({ name, s: 5, a: 2, r: 28, box: [0, reach, 40, 150], dmg, onHit: 0, onBlock: 0, level: "throw", push: 900, stop: 10, down: true, firm: true });

const lash = (name: string, s: number, near: number, reach: number, dmg: number, more: Partial<Spec> = {}): Spec => ({ name, s, a: 5, r: 24, box: [near, reach, 50, 150], dmg, onHit: 3, onBlock: -8, level: "mid", push: 380, stop: 11, rope: true, onlyHit: ["5E", "SP"], ...more });
const whirl = (name: string, dmg: number, reach: number, turn: number): Spec => ({ ...toss(name, dmg, reach), s: 11, a: 3, r: turn + 22 });
export const CAST: Cast[] = [
  {
    id: "mozu", name: "モズ", title: "銛打ち", height: 212, crouch: 132, width: 34, hp: 1010, loft: 100, walkF: 260, walkB: 290, dash: 720, dashT: 19, back: 640, backT: 23, jumpV: 1560, jumpX: 430,
    moves: build({
      "5A": { name: "柄打ち", s: 6, a: 3, r: 12, box: [24, 128, 116, 172], dmg: 37, onHit: 4, onBlock: -2, level: "mid", push: 520, stop: 7, firm: true, chain: ["2A", "5B", "2B", "6B", ...SPECIALS] },
      "2A": { name: "石突き", s: 7, a: 3, r: 10, box: [24, 132, 4, 50], dmg: 33, onHit: 3, onBlock: -3, level: "low", push: 460, stop: 6, firm: true, low: true, chain: ["5B", "2B", ...SPECIALS] },
      "5B": { name: "長突き", s: 14, a: 4, r: 24, box: [50, 290, 92, 166], dmg: 71, onHit: 2, onBlock: -8, level: "mid", push: 900, stop: 11, chain: SPECIALS, onlyHit: ["6B"] },
      "2B": { name: "足払い", s: 14, a: 4, r: 25, box: [40, 280, 0, 32], dmg: 65, onHit: 0, onBlock: -9, level: "low", push: 720, stop: 10, low: true, down: true },
      "6B": { name: "打ち下ろし", s: 22, a: 4, r: 19, box: [24, 204, 20, 200], dmg: 81, onHit: 4, onBlock: -9, level: "over", push: 640, stop: 11, go: [[8, 20, 260]], onlyHit: SPECIALS },
      jA: { name: "空中柄打ち", s: 6, a: 6, r: 10, box: [0, 132, -6, 104], dmg: 40, onHit: 10, onBlock: 4, level: "over", push: 460, stop: 7 },
      jB: { name: "空中薙ぎ", s: 10, a: 5, r: 16, box: [0, 176, -24, 104], dmg: 57, onHit: 13, onBlock: 6, level: "over", push: 620, stop: 10 },
      T: toss("鉤投げ", 124),
      "5C": { name: "銛投げ", s: 21, a: 5, r: 30, box: [110, 640, 92, 170], dmg: 81, onHit: 2, onBlock: -10, level: "mid", push: 900, stop: 12, blow: [900, 760], thrown: true },
      "6C": { name: "引き潮", s: 22, a: 4, r: 22, box: [60, 400, 60, 120], dmg: 65, onHit: 2, onBlock: -9, level: "mid", push: 900, stop: 11, go: [[4, 17, -1050]], thrown: true },
      "2C": { name: "跳ね上げ", s: 8, a: 8, r: 27, box: [12, 112, 90, 330], dmg: 98, onHit: 0, onBlock: -18, level: "mid", push: 500, stop: 12, launch: [150, 1500], airInv: [1, 14] },
      "4C": { name: "鎖払い", s: 20, a: 4, r: 28, box: [24, 150, 0, 60], dmg: 75, onHit: 3, onBlock: -8, level: "low", push: 300, stop: 9, line: "flat", firm: true },
      SP: { name: "大時化", s: 11, a: 12, r: 38, box: [20, 340, 70, 200], dmg: 104, line: "any", hits: 3, gap: 4, onHit: 0, onBlock: -24, level: "mid", push: 700, stop: 8, stops: [5, 12], down: true, blow: [1180, 1480], inv: [1, 12], freeze: 42 },
      "5E": tug("引く", "pull"), "6E": lash("鎖打ち", 17, 170, 520, 63), "4E": tug("繰り出す", "out", 6, 14), "2E": tug("波打ち", "wave", 10, 20), jE: tug("引き潮渡り", "pull", 5, 18), "4T": whirl("鎖ぶん回し", 104, 190, 44),
    }),
  },
  {
    id: "gozu", name: "ゴズ", title: "屠殺人", height: 206, crouch: 146, width: 46, hp: 1185, loft: 76, heavy: true, walkF: 300, walkB: 215, dash: 640, dashT: 21, back: 520, backT: 25, jumpV: 1500, jumpX: 340,
    moves: build({
      "5A": { name: "掌底", s: 6, a: 3, r: 12, box: [24, 130, 110, 164], dmg: 40, onHit: 4, onBlock: -2, level: "mid", push: 480, stop: 8, firm: true, chain: ["2A", "5B", "6B", ...SPECIALS] },
      "2A": { name: "膝裏", s: 7, a: 3, r: 11, box: [24, 134, 4, 54], dmg: 36, onHit: 3, onBlock: -2, level: "low", push: 420, stop: 7, firm: true, low: true, chain: ["5B", "2B", ...SPECIALS] },
      "5B": { name: "大槌", s: 12, a: 5, r: 24, box: [24, 176, 92, 170], dmg: 79, onHit: 4, onBlock: -7, level: "mid", push: 980, stop: 14, chain: SPECIALS, onlyHit: ["6B"] },
      "2B": { name: "払い腕", s: 13, a: 5, r: 23, box: [24, 170, 0, 50], dmg: 82, onHit: 0, onBlock: -8, level: "low", push: 720, stop: 12, low: true, down: true },
      "6B": { name: "組み落とし", s: 24, a: 4, r: 20, box: [24, 164, 20, 220], dmg: 61, onHit: 5, onBlock: -9, level: "over", push: 460, stop: 14, go: [[8, 20, 360]], onlyHit: SPECIALS },
      jA: { name: "空中肘", s: 7, a: 7, r: 10, box: [-10, 108, -10, 108], dmg: 45, onHit: 11, onBlock: 5, level: "over", push: 380, stop: 8 },
      jB: { name: "のしかかり", s: 11, a: 9, r: 14, box: [-40, 142, -30, 136], dmg: 86, onHit: 14, onBlock: 7, level: "over", push: 460, stop: 13 },
      T: toss("背負い", 108, 100),
      "5C": { name: "鉄砲", s: 15, a: 4, r: 24, box: [24, 172, 96, 170], dmg: 84, onHit: 0, onBlock: -10, level: "mid", push: 1500, stop: 14, blow: [1700, 780] },
      "6C": { name: "解体", s: 8, a: 2, r: 30, box: [0, 128, 40, 190], dmg: 178, onHit: 0, onBlock: 0, level: "throw", push: 700, stop: 14, down: true },
      "2C": { name: "鎖踏み", s: 10, a: 6, r: 19, box: [0, 140, 0, 30], dmg: 49, onHit: 6, onBlock: -7, level: "low", push: 0, stop: 10, low: false, root: 54, special: "pin" },
      "4C": { name: "肩当て", s: 17, a: 8, r: 26, box: [24, 104, 40, 170], dmg: 84, onHit: 0, onBlock: -13, level: "mid", push: 1000, stop: 13, blow: [1400, 800], go: [[6, 25, 800]], airInv: [6, 24] },
      SP: { name: "総手繰り", s: 15, a: 4, r: 46, box: [0, 120, 0, 40], dmg: 275, onHit: 0, onBlock: 0, level: "throw", push: 300, stop: 18, down: true, blow: [1250, 1250], show: 12, inv: [1, 14], freeze: 42, pull: 999, line: "any" },
      "5E": tug("引く", "pull", 9, 26), "6E": lash("鎖槌", 21, 130, 400, 88, { blow: [1300, 820], stop: 14 }), "4E": tug("手繰る", "reel", 6, 15), "2E": tug("波打ち", "wave", 10, 20), jE: tug("落ち錨", "pull", 7, 20), "4T": whirl("大車輪", 128, 170, 54),
    }),
  },
  {
    id: "itachi", name: "イタチ", title: "掏摸", height: 160, crouch: 100, width: 28, hp: 1146, loft: 122, light: true, walkF: 430, walkB: 380, dash: 960, dashT: 15, back: 820, backT: 19, jumpV: 1600, jumpX: 560,
    moves: build({
      "5A": { name: "小突き", s: 5, a: 3, r: 10, box: [24, 94, 90, 128], dmg: 33, onHit: 5, onBlock: -2, level: "mid", push: 560, stop: 6, firm: true, chain: ["2A", "5B", "2B", "6B", ...SPECIALS] },
      "2A": { name: "足先", s: 5, a: 3, r: 9, box: [24, 98, 0, 28], dmg: 26, onHit: 4, onBlock: -1, level: "low", push: 380, stop: 6, firm: true, low: true, chain: ["2A", "5B", "2B", "6B", ...SPECIALS] },
      "5B": { name: "回し蹴り", s: 9, a: 4, r: 18, box: [24, 124, 86, 136], dmg: 60, onHit: 4, onBlock: -6, level: "mid", push: 760, stop: 10, chain: SPECIALS, onlyHit: ["6B"] },
      "2B": { name: "滑り払い", s: 9, a: 4, r: 21, box: [24, 124, 0, 30], dmg: 60, onHit: 0, onBlock: -9, level: "low", push: 620, stop: 9, low: true, down: true, go: [[4, 12, 300]] },
      "6B": { name: "踵落とし", s: 23, a: 4, r: 20, box: [24, 114, 10, 160], dmg: 63, onHit: 4, onBlock: -8, level: "over", push: 460, stop: 10, go: [[5, 17, 460]], onlyHit: SPECIALS },
      jA: { name: "空中膝", s: 5, a: 8, r: 8, box: [-8, 60, -10, 50], dmg: 35, onHit: 11, onBlock: 5, level: "over", push: 340, stop: 7 },
      jB: { name: "掻き裂き", s: 8, a: 5, r: 14, box: [-20, 98, -20, 64], dmg: 56, onHit: 14, onBlock: 7, level: "over", push: 460, stop: 9 },
      T: toss("巻き投げ", 87, 86),
      "5C": { name: "飛び蹴り", s: 15, a: 8, r: 24, box: [24, 104, 50, 120], dmg: 72, onHit: 1, onBlock: -9, level: "mid", push: 700, stop: 10, blow: [1500, 1020], go: [[6, 21, 1050]] },
      "6C": { name: "股抜け", s: 14, a: 7, r: 17, box: [0, 98, 0, 36], dmg: 60, onHit: 3, onBlock: -12, level: "low", push: 380, stop: 9, low: true, dive: true, go: [[3, 26, 1000]] },
      "2C": { name: "昇り蹴り", s: 6, a: 9, r: 29, box: [12, 70, 40, 260], dmg: 68, onHit: 0, onBlock: -20, level: "mid", push: 380, stop: 11, launch: [220, 1420], inv: [1, 6], hop: [5, 1250, 200] },
      "4C": { name: "鎖渡り", s: 17, a: 12, r: 12, box: [-10, 84, -10, 90], dmg: 60, onHit: -1, onBlock: -9, level: "over", push: 620, stop: 9, special: "ride", hop: [5, 900, 0] },
      SP: { name: "百裂き", s: 8, a: 32, r: 30, box: [20, 122, 40, 150], dmg: 76, line: "any", hits: 5, gap: 7, onHit: 0, onBlock: -22, level: "mid", push: 200, stop: 6, stops: [4, 3, 2, 12], down: true, blow: [1330, 1420], inv: [1, 9], go: [[4, 14, 2200]], freeze: 42 },
      "5E": tug("引く", "pull"), "6E": lash("鎖鞭", 13, 130, 380, 48), "4E": tug("手繰る", "reel", 6, 15), "2E": tug("波打ち", "wave", 10, 20), jE: tug("鎖飛び", "pull", 4, 14), "4T": whirl("独楽回し", 85, 150, 32),
    }),
  },
  {
    id: "yomi", name: "ヨミ", title: "葬儀屋", height: 198, crouch: 122, width: 28, hp: 1110, loft: 108, walkF: 330, walkB: 300, dash: 840, dashT: 19, back: 740, backT: 23, jumpV: 1540, jumpX: 420,
    moves: build({
      "5A": { name: "指弾き", s: 6, a: 3, r: 9, box: [24, 122, 104, 156], dmg: 32, onHit: 4, onBlock: -1, level: "mid", push: 460, stop: 7, firm: true, chain: ["2A", "5B", "2B", "6B", ...SPECIALS] },
      "2A": { name: "袖払い", s: 7, a: 3, r: 10, box: [24, 132, 2, 48], dmg: 26, onHit: 3, onBlock: -2, level: "low", push: 430, stop: 6, firm: true, low: true, chain: ["5B", "2B", ...SPECIALS] },
      "5B": { name: "手刀", s: 11, a: 4, r: 20, box: [24, 158, 96, 146], dmg: 55, onHit: 4, onBlock: -7, level: "mid", push: 820, stop: 11, chain: SPECIALS, onlyHit: ["6B"] },
      "2B": { name: "這い手", s: 10, a: 5, r: 20, box: [24, 184, 0, 34], dmg: 50, onHit: 0, onBlock: -8, level: "low", push: 660, stop: 10, low: true, down: true },
      "6B": { name: "釘打ち", s: 22, a: 4, r: 18, box: [24, 164, 16, 200], dmg: 52, onHit: 4, onBlock: -9, level: "over", push: 520, stop: 11, onlyHit: SPECIALS },
      jA: { name: "空中蹴り", s: 6, a: 6, r: 9, box: [0, 118, -8, 106], dmg: 34, onHit: 10, onBlock: 4, level: "over", push: 400, stop: 7 },
      jB: { name: "棺車", s: 10, a: 6, r: 15, box: [-30, 142, -26, 112], dmg: 54, onHit: 13, onBlock: 6, level: "over", push: 540, stop: 10 },
      T: toss("首吊り", 83),
      "5C": { name: "杭打ち", s: 10, a: 2, r: 9, box: [0, 0, 0, 0], dmg: 0, onHit: 0, onBlock: 0, level: "mid", push: 0, stop: 0, special: "peg", firm: true },
      "6C": { name: "杭渡り", s: 10, a: 2, r: 16, box: [0, 0, 0, 0], dmg: 0, onHit: 0, onBlock: 0, level: "mid", push: 0, stop: 0, special: "zip", inv: [4, 14] },
      "2C": { name: "吊り上げ", s: 8, a: 7, r: 24, box: [12, 92, 60, 270], dmg: 66, onHit: 0, onBlock: -17, level: "mid", push: 420, stop: 11, launch: [150, 1520], airInv: [1, 14] },
      "4C": { name: "首縄", s: 14, a: 4, r: 20, box: [24, 178, 30, 70], dmg: 55, onHit: -1, onBlock: -9, level: "mid", push: 0, stop: 11, pull: 120 },
      SP: { name: "葬列", s: 12, a: 23, r: 34, box: [20, 156, 0, 190], dmg: 85, line: "any", hits: 4, gap: 7, onHit: 0, onBlock: -22, level: "mid", push: 260, stop: 8, stops: [6, 4, 12], down: true, blow: [1120, 1520], inv: [1, 12], freeze: 42 },
      "5E": tug("引く", "pull"), "6E": lash("鎖打ち", 15, 150, 460, 45, { pull: 60 }), "4E": tug("手繰る", "reel", 6, 15), "2E": tug("波打ち", "wave", 10, 20), jE: tug("首吊り渡り", "pull", 5, 18), "4T": whirl("鎖背負い", 70, 170, 32),
    }),
  },
];
