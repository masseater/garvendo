const { chromium } = require("playwright"), fs = require("fs");
const [, , out, name, ...views] = process.argv, parse = (v) => { const o = { az: 0, x: 0, y: 100, z: 0, w: 220, W: 480, H: 720 }; for (const p of v.split(",")) { const [k, s] = p.split("="); o[k] = s === undefined ? 1 : /^-?[\d.]+$/.test(s) ? Number(s) : s; } return { ...o, at: [o.x, o.y, o.z], soft: !!o.soft, ...(o.gx === undefined ? {} : { aim: [o.gx, o.gy ?? 0] }) }; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 480 } }); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 900))); p.on("console", (m) => m.type() === "error" && console.log("LOG", m.text().slice(0, 600))); await p.goto(`${process.env.URL ?? "http://localhost:5199/"}model.html`); await p.waitForFunction("window.ready", null, { polling: 100, timeout: 60000 });
  const u = await p.evaluate(async ([name, list]) => {
    const c = document.createElement("canvas"), k = c.getContext("2d"), src = document.querySelector("canvas"); for (const v of list) { v.name = String(v.n ?? name); } for (const n of new Set(list.map((v) => v.name))) await load(n); for (const s of new Set(list.map((v) => v.stage).filter((s) => s !== undefined))) await stage(s); c.width = list.reduce((s, v) => s + v.W, 0); c.height = Math.max(...list.map((v) => v.H)); let x = 0; for (const v of list) { view(v.name, v); k.drawImage(src, x, 0); x += v.W; } return c.toDataURL("image/jpeg", 0.92);
  }, [name, views.map(parse)]); fs.writeFileSync(out, Buffer.from(u.split(",")[1], "base64")); await b.close();
})();
