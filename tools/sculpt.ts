import { mkdirSync, writeFileSync } from "node:fs";
import { BODIES, sculpt } from "../src/sculpt/bodies.ts";
import { deflateRawSync } from "node:zlib";
import { pack, squeeze } from "../src/sculpt/mesh.ts";
mkdirSync("public/body", { recursive: true });
for (const ch of process.argv[2] ? [Number(process.argv[2])] : BODIES.map((_, i) => i)) { const t = Date.now(), s = sculpt(ch), d = deflateRawSync(squeeze(pack(s)), { level: 9 }); writeFileSync(`public/body/${ch}.bin`, d); console.log(ch, s.pos.length / 3, "verts", s.idx.length / 3, "tris", (d.length / 1e6).toFixed(1) + "MB", Date.now() - t + "ms"); }
