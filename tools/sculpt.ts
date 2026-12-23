import { mkdirSync, writeFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { BODIES, sculpt } from "../src/sculpt/bodies.ts";
import { pack, squeeze } from "../src/sculpt/crate.ts";
import type { Soup } from "../src/sculpt/mesh.ts";
import { PROPS } from "../src/sculpt/props.ts";
const all: readonly (readonly [string, () => { soup: Soup; nodes: unknown }])[] = [...BODIES.map((_, i) => [String(i), () => sculpt(i)] as const), ...PROPS.map(([n, f]) => [n, () => ({ soup: f(), nodes: [] })] as const)];
const make = (name: string) => { const t = Date.now(), { soup: s, nodes } = all.find(([n]) => n === name)![1](), d = deflateRawSync(squeeze(pack(s, { nodes })), { level: 9 }); writeFileSync(`public/body/${name}.bin`, d); if (process.env.PARTS) console.log(s.tone.map((t) => `${s.mat[t.from]}:${t.to - t.from}`).join(" ")); return `${name} ${s.pos.length / 3} verts ${s.idx.length / 3} tris ${(d.length / 1e3).toFixed(0)}KB ${Date.now() - t}ms`; };
if (isMainThread) {
  mkdirSync("public/body", { recursive: true }); const only = process.argv.slice(2), todo = all.map(([n]) => n).filter((n) => !only.length || only.includes(n)); if (todo.length === 1) console.log(make(todo[0])); else {
    const next = (w: Worker) => { const n = todo.shift(); if (n) w.postMessage(n); else void w.terminate(); }; for (let i = 0; i < Math.min(availableParallelism(), todo.length + 1); i++) { const w = new Worker(new URL(import.meta.url), { workerData: 1 }); w.on("message", (m: string) => { console.log(m); next(w); }); w.on("error", (e) => { console.error(e); process.exit(1); }); next(w); }
  }
} else if (workerData) parentPort!.on("message", (n: string) => parentPort!.postMessage(make(n)));
