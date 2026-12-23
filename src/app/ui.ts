import { buildFont } from "../view/type.ts";
type Kid = Node | string | number | null | undefined | false;
export const h = (tag: string, cls = "", ...kids: Kid[]): HTMLElement => { const e = document.createElement(tag); if (cls.startsWith("#")) { const [id, ...c] = cls.slice(1).split("."); e.id = id; e.className = c.join(" "); } else if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : String(k)); return e; };
const rnd = (s: number) => { const x = Math.sin(s * 91.3) * 7411.7; return x - Math.floor(x); };
export const carve = (e: HTMLElement, seed: number, edges = "trbl", deep = 0.42) => { const p: string[] = [], n = 14, q = (i: number) => (rnd(seed + i) * deep).toFixed(2); for (let i = 0; i <= n; i++) p.push(`${((i / n) * 100).toFixed(1)}% ${edges.includes("t") ? q(i) : 0}rem`); for (let i = 1; i <= n; i++) p.push(`calc(100% - ${edges.includes("r") ? q(i + 20) : 0}rem) ${((i / n) * 100).toFixed(1)}%`); for (let i = 1; i <= n; i++) p.push(`${(100 - (i / n) * 100).toFixed(1)}% calc(100% - ${edges.includes("b") ? q(i + 40) : 0}rem)`); for (let i = 1; i < n; i++) p.push(`${edges.includes("l") ? q(i + 60) : 0}rem ${(100 - (i / n) * 100).toFixed(1)}%`); e.style.clipPath = `polygon(${p.join(",")})`; return e; };
export type Item = { big?: string; text?: string; say?: string; val?: () => string; turn?: (d: number) => void; go?: () => void; off?: boolean; id?: string };
export type Press = { x: number; y: number; ok: boolean; back: boolean; pause: boolean };
export class Menu {
  el: HTMLElement; at = 0; rows: HTMLElement[] = [];
  constructor(public items: Item[], private onMove: (i: Item) => void = () => {}, private noise: (k: "move" | "ok" | "back") => void = () => {}, cls = "menu") {
    this.el = h("div", cls); items.forEach((it, i) => { const r = h("div", "row" + (it.off ? " off" : ""), it.big ? h("span", "big", it.big) : null, it.text ? h("span", it.big ? "gloss" : "", it.text) : null, it.val ? h("span", "val", it.val()) : null); if (it.id) r.dataset.id = it.id; carve(r, i * 7 + 3, "rb", 0.3); r.addEventListener("mousemove", () => { if (this.at !== i) this.move(i); }); r.addEventListener("click", (e) => { this.move(i); if (it.turn) { const b = r.getBoundingClientRect(); this.turn(e.clientX < b.left + b.width * 0.72 && it.go === undefined ? 1 : 1); } else this.ok(); }); this.rows.push(r); this.el.append(r); });
    this.at = Math.max(0, items.findIndex((i) => !i.off)); this.paint();
  }
  get item() { return this.items[this.at]; }
  paint() { this.rows.forEach((r, i) => { r.classList.toggle("on", i === this.at); const v = this.items[i].val, e = r.querySelector(".val"); if (v && e) e.textContent = v(); }); if (this.items.length) this.onMove(this.item); }
  move(i: number) { this.at = i; this.noise("move"); this.paint(); }
  turn(d: number) { if (this.item.turn) { this.item.turn(d); this.noise("move"); this.paint(); } }
  ok() { if (this.item.off) return; if (this.item.go) { this.noise("ok"); this.item.go(); } else if (this.item.turn) this.turn(1); }
  press(p: Press) { if (!this.items.length) return; if (p.y) { let i = this.at; do i = (i + p.y + this.items.length) % this.items.length; while (this.items[i].off && i !== this.at); this.move(i); } if (p.x) this.turn(p.x); if (p.ok) this.ok(); }
}
export const setup = async () => {
  const f = new FontFace("Garvendo", buildFont()); await f.load(); document.fonts.add(f);
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!, d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = rnd(i * 0.37) * 0.6 + rnd(Math.floor(i / 256) * 3.1 + (i % 256 >> 4)) * 0.4; d.data[i * 4] = 120; d.data[i * 4 + 1] = 62; d.data[i * 4 + 2] = 44; d.data[i * 4 + 3] = v > 0.62 ? (v - 0.62) * 90 : 0; } x.putImageData(d, 0, 0); document.documentElement.style.setProperty("--grain", `url(${c.toDataURL()})`);
};
export const fit = (box: HTMLElement) => { const W = innerWidth, H = innerHeight, w = Math.min(W, (H * 16) / 9), hh = (w * 9) / 16; box.style.width = `${w}px`; box.style.height = `${hh}px`; box.style.left = `${(W - w) / 2}px`; box.style.top = `${(H - hh) / 2}px`; document.documentElement.style.fontSize = `${w / 100}px`; return [w, hh]; };
