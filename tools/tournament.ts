import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { writeFileSync } from "node:fs";
import { CAST, slotIndex } from "../src/sim/cast.ts";
import { OWNER, PLAN_NAMES, STYLES, type Style } from "../src/sim/cpu.ts";
import { S } from "../src/sim/types.ts";
import { lit, project, shadowSpan } from "../src/sim/world.ts";
import { U } from "../src/tuning.ts";
import { playMatch } from "./match.ts";
type Job = { kind: string; a: number; b: number; sa: Style; sb: Style; seed: number };
type Out = { kind: string; a: number; b: number; r: number; f: number; rounds: number; swings: number[]; hits: Record<string, number>; scene: Record<string, Record<string, number>>; lead: number; down: number; back: number; dmg: Record<string, number>; maxCombo: number; notes: Record<string, number> };
const inc = (o: Record<string, number>, k: string, n = 1) => { o[k] = (o[k] ?? 0) + n; };
const run = (j: Job): Out => {
  const out: Out = { kind: j.kind, a: j.a, b: j.b, r: -1, f: 0, rounds: 0, swings: Array(32).fill(0), hits: {}, scene: { 立ち回り: {}, 攻め: {}, 守り: {}, 逆転: {} }, lead: 0, down: 0, back: 0, dmg: {}, maxCombo: 0, notes: {} };
  let sign = 0; let worst = [0, 0];
  const w = playMatch(j.a, j.b, j.seed, j.sa, j.sb, (w) => {
    const [p, q] = w.p, pr = (p.hp / CAST[p.ch].hp) * 100, qr = (q.hp / CAST[q.ch].hp) * 100;
    if (Math.abs(pr - qr) > 8 && Math.sign(pr - qr) !== sign) { if (sign) out.lead++; sign = Math.sign(pr - qr); }
    worst = [Math.max(worst[0], qr - pr), Math.max(worst[1], pr - qr)];
    for (const e of w.ev) {
      if (e.k === "swing" || e.k === "super") {
        const f = w.p[e.who], o = w.p[1 - e.who], mv = e.k === "super" ? 12 : slotIndex[e.note as keyof typeof slotIndex]; out.swings[e.who * 16 + mv]++;
        const mr = e.who ? qr : pr, or = e.who ? pr : qr, foeAtk = o.st === S.ATK && Math.abs(o.x - f.x) < 330 * U;
        const scene = or - mr > 30 ? "逆転" : o.st === S.HIT || o.st === S.AIRHIT || o.st === S.BLOCK || o.st === S.DOWN || o.st === S.RISE ? "攻め" : foeAtk || f.blockRun > 0 ? "守り" : "立ち回り";
        const m = CAST[f.ch].moves[mv]; let use = "";
        if (e.k === "super") use = "長い影で超必殺"; else if (e.note === "6E") use = "灯を送る"; else if (e.note === "5E") use = "灯を下げる"; else if (e.note === "4E" || m.special === "lampBehind") use = "灯を背負う"; else if (m.special === "lampAcross") use = "灯を相手の裏へ"; else if (m.special === "plant" || m.special === "warp") use = "影を置く・渡る";
        else if (lit(w) && m.dmg > 0 && !m.noShadow) { const dir = f.face, reach = (Math.abs(project(w, f.x + dir * m.box[1] * U, m.box[3] * U) - f.x) + 0) / U, d = Math.abs(o.x - f.x) / U; if (d > m.box[1] + CAST[o.ch].width && (reach > d - 15 || shadowSpan(w, o)[dir > 0 ? 0 : 1] * dir < (f.x + dir * m.box[1] * U) * dir)) use = m.level === "low" ? "相手の影を踏む" : "自分の影で届かせる"; }
        inc(out.scene[scene], use || "影を使わない技");
      }
      if (e.k === "gust" && e.note === "yield") { const mr = e.who ? qr : pr, or = e.who ? pr : qr; inc(out.scene[or - mr > 30 ? "逆転" : "守り"], "ガードで灯を受け流す"); }
      if (e.k === "hit") { inc(out.hits, e.via); inc(out.notes, e.note); }
      if (e.k === "ko") { out.rounds++; for (const i of [0, 1]) if (worst[i] > 30) { out.down++; if (e.who === i) out.back++; } worst = [0, 0]; sign = 0; }
    }
    out.maxCombo = Math.max(out.maxCombo, p.comboDmg, q.comboDmg);
  });
  out.r = w.result; out.f = w.f; return out;
};
if (!isMainThread) { parentPort!.postMessage((workerData as Job[]).map(run)); }
else {
  const N = Number(process.argv[2] ?? 24), top = STYLES[4], blind: Style = { ...top, name: "影を使わない", blind: true };
  const jobs: Job[] = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let i = 0; i < N; i++) jobs.push({ kind: "pair", a, b, sa: top, sb: top, seed: a * 1009 + b * 9176 + i * 77 + 5 });
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let i = 0; i < Math.max(2, N >> 1); i++) { const s = i * 91 + a * 7 + b * 13; jobs.push(i % 2 ? { kind: "blind", a, b, sa: blind, sb: top, seed: s } : { kind: "blind~", a, b, sa: top, sb: blind, seed: s }); }
  for (const n of PLAN_NAMES) if (!["wait", "guard", "low", "fwd", "back", "dash", "backdash", "hop"].includes(n)) for (let a = 0; a < 4; a++) if ((OWNER[n] ?? a) === a) for (let i = 0; i < Number(process.env.SPAM ?? 40); i++) jobs.push({ kind: "spam:" + n, a, b: i % 4, sa: { ...top, only: [n, "fwd", "low"], noise: 0 }, sb: top, seed: i * 31 + a });
  for (let l = 0; l < 4; l++) for (let i = 0; i < N; i++) jobs.push({ kind: "level:" + l, a: i % 4, b: (i >> 2) % 4, sa: STYLES[l], sb: STYLES[l + 1], seed: i * 17 + l });
  const only = process.env.KINDS?.split(","), chosen = only ? jobs.filter((j) => only.some((k) => j.kind.startsWith(k))) : jobs;
  const parts: Job[][] = [[], [], [], []]; chosen.forEach((j, i) => parts[i % 4].push(j));
  const t = performance.now();
  const res = (await Promise.all(parts.map((p) => new Promise<Out[]>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: p }); w.on("message", ok); w.on("error", no); })))).flat();
  const rate = (xs: Out[], me = 0) => { const d = xs.filter((x) => x.r < 2); return d.length ? +(d.filter((x) => x.r === me).length / d.length).toFixed(3) : NaN; };
  const pair = res.filter((x) => x.kind === "pair"), ids = CAST.map((c) => c.name);
  const matrix = CAST.map((_, a) => CAST.map((_, b) => { const xs = [...pair.filter((x) => x.a === a && x.b === b).map((x) => (x.r === 0 ? 1 : x.r === 2 ? 0.5 : 0)), ...pair.filter((x) => x.a === b && x.b === a).map((x) => (x.r === 1 ? 1 : x.r === 2 ? 0.5 : 0))]; return +(xs.reduce((s: number, v) => s + v, 0) / xs.length).toFixed(3); }));
  const total = matrix.map((r, i) => +((r.reduce((s, v, j) => s + (i === j ? 0 : v), 0)) / 3).toFixed(3));
  const scene: Record<string, Record<string, number>> = {}; for (const x of pair) for (const [k, v] of Object.entries(x.scene)) { scene[k] ??= {}; for (const [q, n] of Object.entries(v)) inc(scene[k], q, n); }
  const share = Object.fromEntries(Object.entries(scene).map(([k, v]) => { const s = Object.values(v).reduce((a, b) => a + b, 0); return [k, Object.fromEntries(Object.entries(v).sort((a, b) => b[1] - a[1]).map(([q, n]) => [q, +(n / s).toFixed(3)]))]; }));
  const swings = CAST.map((c, k) => { const s = Array(16).fill(0); for (const x of pair) { if (x.a === k) for (let m = 0; m < 16; m++) s[m] += x.swings[m]; if (x.b === k) for (let m = 0; m < 16; m++) s[m] += x.swings[16 + m]; } const t = s.reduce((a, b) => a + b, 0); return [c.name, Object.fromEntries(s.map((v, m) => [c.moves[m].slot, +(v / t).toFixed(3)]))]; });
  const hits: Record<string, number> = {}, notes: Record<string, number> = {}; for (const x of pair) { for (const [k, v] of Object.entries(x.hits)) inc(hits, k, v); for (const [k, v] of Object.entries(x.notes)) inc(notes, k, v); }
  const rounds = pair.reduce((s, x) => s + x.rounds, 0);
  const bl = [...res.filter((x) => x.kind === "blind").map((x) => x.r === 0), ...res.filter((x) => x.kind === "blind~").map((x) => x.r === 1)];
  const spam = Object.fromEntries([...new Set(res.filter((x) => x.kind.startsWith("spam")).map((x) => x.kind))].map((k) => [k, CAST.map((_, a) => rate(res.filter((x) => x.kind === k && x.a === a)))]));
  const report = { commit: process.env.COMMIT ?? "", perPairing: N * 2, matches: res.length, seconds: +((performance.now() - t) / 1000).toFixed(1), names: ids, matrix, total, mirrorP1: rate(pair.filter((x) => x.a === x.b)), roundSeconds: +(pair.reduce((s, x) => s + x.f, 0) / rounds / 60).toFixed(1), leadChangesPerRound: +(pair.reduce((s, x) => s + x.lead, 0) / rounds).toFixed(2), comebackRate: +(pair.reduce((s, x) => s + x.back, 0) / Math.max(1, pair.reduce((s, x) => s + x.down, 0))).toFixed(3), maxComboDamage: Math.max(...pair.map((x) => x.maxCombo)), withoutShadowWinRate: +(bl.filter(Boolean).length / bl.length).toFixed(3), withoutShadowMatches: bl.length, spam, levelUpperWins: [0, 1, 2, 3].map((l) => +(1 - rate(res.filter((x) => x.kind === "level:" + l))).toFixed(3)), hits, notes, scene: share, swings: Object.fromEntries(swings) };
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(report, null, 1));
  if (process.env.BRIEF) console.log(JSON.stringify({ t: report.seconds, matrix, total, round: report.roundSeconds, lead: report.leadChangesPerRound, back: report.comebackRate, blind: report.withoutShadowWinRate, spam, lv: report.levelUpperWins }).replaceAll('"spam', '\n"spam'));
  else console.log(JSON.stringify(report, null, 1).replace(/\n\s{3,}/g, " ").replace(/\n\s*([\]}])/g, "$1"));
}
