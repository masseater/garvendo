import { HEAD, STRIDE, swell } from "../sculpt/crate.ts";
import type { Node } from "../sculpt/drape.ts";
import { feelers, type Feel } from "./floor.ts";
import type { Gpu, Skin } from "./gpu.ts";
export type Cast3 = { skin: Skin; nodes: Node[]; feel?: Feel };
export const body = async (url: string): Promise<ArrayBuffer> => { const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`); return swell(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer())); };
export const noteOf = (b: ArrayBuffer): { nodes?: Node[] } => { const v = new DataView(b), at = HEAD + v.getUint32(0, true) * STRIDE + v.getUint32(4, true) * 4; return JSON.parse(new TextDecoder().decode(new Uint8Array(b, at, v.getUint32(8, true)))) as { nodes?: Node[] }; };
export const dress = (gpu: Gpu, b: ArrayBuffer): Cast3 => ({ skin: gpu.skin(b), nodes: noteOf(b).nodes ?? [], feel: feelers(b) });
