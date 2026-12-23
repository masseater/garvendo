const { chromium } = require("playwright"), fs = require("fs");
const [, , out, a, b, stage, seed, from, count, every, cols = "5", H = "360", zoom = "0"] = process.argv, url = process.env.URL ?? "http://localhost:5199/";
(async () => {
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 640, height: 360 } }); p.on("pageerror", (e) => console.log("ERR", e.stack.slice(0, 700)));
  await p.addInitScript(() => localStorage.setItem("garvendo.v2", JSON.stringify({ taught: true }))); await p.goto(url + "#hold"); await p.waitForFunction("window.garvendo?.app.screen", null, { polling: 100, timeout: 90000 });
  const u = await p.evaluate(([a, b, stage, seed, from, count, every, cols, H, zoom]) => {
    const g = window.garvendo, app = g.app, W = Math.round((H * 16) / 9), c = document.querySelector("canvas"), o = document.createElement("canvas"), x = o.getContext("2d"); app.hold = true; app.pick = { chars: [a, b], skins: [0, 0], stage, level: 4 }; app.begin("cpu"); app.match.cpus = [g.createCpu(0, seed, g.STYLES[4]), g.createCpu(1, seed + 100, g.STYLES[4])]; app.target = () => [W, H];
    o.width = W * cols; o.height = H * Math.ceil(count / cols); for (let i = 0; i < from; i++) app.tick(); for (let n = 0; n < count; n++) { for (let k = 0; k < every; k++) app.tick(); if (zoom) { const s = app.scene, q = app.world.p; s.cam.x = (q[0].x + q[1].x) / 200; s.cam.w = Math.max(zoom, Math.abs(q[0].x - q[1].x) / 100 + 220); s.cam.y = s.cam.w * 0.28 - 30 + Math.max(q[0].y, q[1].y) / 260; } app.draw(); x.drawImage(c, (n % cols) * W, Math.floor(n / cols) * H); x.fillStyle = "#fff"; x.font = "bold 16px sans-serif"; x.fillText(String(from + (n + 1) * every), (n % cols) * W + 8, Math.floor(n / cols) * H + H - 10); } return o.toDataURL("image/jpeg", 0.9);
  }, [+a, +b, +stage, +seed, +from, +count, +every, +cols, +H, +zoom]); fs.writeFileSync(out, Buffer.from(u.split(",")[1], "base64")); await br.close();
})();
