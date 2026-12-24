const { chromium } = require("playwright"), fs = require("fs"), dir = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 600 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); await p.goto(`${process.env.URL ?? "http://localhost:5199/"}sheet.html`); await p.waitForFunction("window.ready", null, { polling: 100 });
  const urls = await p.evaluate(async () => {
    const { CAST, slotIndex } = await import("/src/sim/cast.ts"), { COMMAND } = await import("/src/app/words.ts"), src = document.querySelector("canvas"), out = [], U = 100;
    const label = (x, t, px, py, s) => { x.font = `bold ${s}px sans-serif`; const n = x.measureText(t).width; x.fillStyle = "#0c0a0a"; x.fillRect(px, py, n + s * 0.9, s * 1.5); x.fillStyle = "#dcd3c2"; x.fillText(t, px + s * 0.45, py + s * 1.1); };
    const stand = (ch) => { setup(ch, (ch + 1) % 4, ch, 900, 960, [0, 0]); run(20); }, pose = (ch, q) => { const m = CAST[ch].moves[slotIndex[q]], whirl = q === "4T", grab = m.level === "throw" && !whirl && q !== "SP"; setup(ch, (ch + 1) % 4, ch, whirl ? 150 : grab ? 96 : 620, 700, [0, 0]); if (q === "SP") world().hot = 60; start(q); for (let i = 0; i < (whirl ? [54, 58, 44, 49][ch] : grab ? m.s + 20 : m.s + 1); i++) { world().freeze = 0; run(1); } const f = world().p[0], y = (f.y / U) * 0.8, a = scene.actors[0].s.at; return [m, whirl ? { x: f.x / U, y: 175, w: 660 } : { x: (f.x / U + a.chest[0]) / 2 + (grab ? 50 : 76), y: 100 + y, w: grab ? 500 : 440 }]; };
    const line = document.createElement("canvas"); line.width = 1920; line.height = 1080; const lx = line.getContext("2d");
    for (let ch = 0; ch < 4; ch++) { stand(ch); const f = world().p[0]; shot(480, 1080, { x: f.x / U + 10, y: 150, w: 250 }); lx.drawImage(src, ch * 480, 0, 480, 1080); lx.fillStyle = "#0c0a0a"; if (ch) lx.fillRect(ch * 480 - 4, 0, 8, 1080); label(lx, `${CAST[ch].name}　${CAST[ch].title}`, ch * 480 + 24, 24, 34); } out.push(["0-4人", line.toDataURL("image/png")]);
    for (let ch = 0; ch < 4; ch++) {
      const c = document.createElement("canvas"); c.width = 1200; c.height = 1800; const x = c.getContext("2d"); stand(ch); const f = world().p[0]; shot(1200, 900, { x: f.x / U + 60, y: 105, w: 400 }); x.drawImage(src, 0, 0, 1200, 900); label(x, `${CAST[ch].name}　${CAST[ch].title}`, 28, 28, 46);
      ["5B", "5C", "6C", "2C", "4C", "6E", "5E", "4T", "SP"].forEach((q, i) => { const [m, cam] = pose(ch, q); shot(800, 600, cam); const px = (i % 3) * 400, py = 900 + Math.floor(i / 3) * 300; x.drawImage(src, px, py, 400, 300); label(x, `${COMMAND[q]}　${m.name}`, px + 10, py + 10, 20); x.strokeStyle = "#0c0a0a"; x.lineWidth = 6; x.strokeRect(px, py, 400, 300); });
      out.push([`${ch + 1}-${CAST[ch].name}`, c.toDataURL("image/png")]);
    } return out;
  }); fs.mkdirSync(dir, { recursive: true }); for (const [n, u] of urls) fs.writeFileSync(`${dir}/${n}.png`, Buffer.from(u.split(",")[1], "base64")); await b.close();
})();
