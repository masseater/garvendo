import { mkdirSync, writeFileSync } from "node:fs";
import { BODIES, sculpt } from "../src/sculpt/bodies.ts";
import { deflateRawSync } from "node:zlib";
import { pack, squeeze, type Soup } from "../src/sculpt/mesh.ts";
import { PROPS } from "../src/sculpt/props.ts";
mkdirSync("public/body", { recursive: true });
const all: readonly (readonly [string, () => Soup])[] = [...BODIES.map((_, i) => [String(i), () => sculpt(i)] as const), ...PROPS], only = process.argv.slice(2);
for (const [name, make] of all) { if (only.length && !only.includes(name)) continue; const t = Date.now(), s = make(), d = deflateRawSync(squeeze(pack(s)), { level: 9 }); writeFileSync(`public/body/${name}.bin`, d); console.log(name, s.pos.length / 3, "verts", s.idx.length / 3, "tris", (d.length / 1e3).toFixed(0) + "KB", Date.now() - t + "ms"); }
