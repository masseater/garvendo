import { writeFileSync } from "node:fs";
import { CAST } from "../src/sim/cast.ts";
import { PHASE, S, type Event, type World } from "../src/sim/types.ts";
import { moveOf, tied } from "../src/sim/world.ts";
import { U } from "../src/tuning.ts";
import { playMatch } from "./match.ts";
const [a, b, seed, out] = process.argv.slice(2), A = +a, B = +b, name = (i: number) => CAST[i ? B : A].name, rows: string[] = [];
const TUG: Record<string, string> = { miss: "引いたが何も起きない", guardmiss: "ガードの中から引いたが踏ん張られた", clash: "同時に引いて弾けた", haul: "相手を引き寄せる", guard: "ガードの中から相手を引き寄せる", self: "踏ん張った相手を引き、自分が鎖をたどって飛び込む", drag: "踏ん張った相手を少し引きずる", floor: "倒れた相手を床の上で引きずり寄せる" }, REEL: Record<string, string> = { hot: "鎖が焼ける（超必殺技が使える）", out: "鎖を繰り出す", pin: "鎖を踏んで留める" };
const say = (e: Event, w: World): string | null => {
  const f = w.p[e.who], o = w.p[1 - e.who], mv = f && moveOf(f), n = mv?.name ?? "";
  switch (e.k) {
    case "hit": return `${n || "鎖"} が当たる${e.via === "rope" ? "（鎖）" : ""}${f.combo > 1 ? ` ${f.combo}段目` : ""} → 相手の体力 ${Math.max(0, Math.round(o.hp))}`;
    case "block": return `${n} をガードされる`; case "throw": return `${n || "投げ"} でつかむ`; case "tech": return "投げを抜ける"; case "super": return `超必殺技 ${e.note}`;
    case "tug": return TUG[e.note] ?? "鎖を引く"; case "snap": return "鎖が伸びきり、相手の側へ跳ね返される"; case "wave": return "鎖に波を送る"; case "reel": return REEL[e.note] ?? "鎖を巻く"; case "peg": return e.note === "break" ? "杭を壊される" : "鎖を杭で留める"; case "zip": return "鎖をたどって跳ぶ"; case "crash": return "壁へ叩きつけられる"; case "spin": return "鎖で振り回す"; case "retie": return "鎖がつながり直す"; case "ko": return "決着"; default: return null;
  }
};
let round = 0, base = 0;
const w = playMatch(A, B, +seed, undefined, undefined, (v) => {
  if (v.round !== round && v.phase === PHASE.FIGHT) { round = v.round; base = v.f; rows.push("", `### ${round}本目`, "", "| 時刻 | 距離 | 鎖の長さ | だれ | できごと |", "| --- | --- | --- | --- | --- |"); }
  if (!round) return; for (const e of v.ev) { const s = say(e, v); if (s) rows.push(`| ${((v.f - base) / 60).toFixed(2)} | ${Math.round(Math.abs(v.p[0].x - v.p[1].x) / U)} | ${tied(v) ? Math.round(v.rope / U) : "切れ"} | ${e.who < 0 ? "" : name(e.who)}${e.who >= 0 && v.p[e.who].st === S.AIR ? "（空中）" : ""} | ${s} |`); }
});
const text = [`# ${name(0)} 対 ${name(1)}（番号 ${seed}、最上位の CPU どうし）`, "", `結果：${w.wins[0]} 対 ${w.wins[1]}、${(w.f / 60).toFixed(0)}秒`, ...rows, ""].join("\n"); if (out) writeFileSync(out, text); else console.log(text);
