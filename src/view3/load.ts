import { swell } from "../sculpt/mesh.ts";
export const body = async (url: string): Promise<ArrayBuffer> => { const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`); return swell(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer())); };
