const { chromium } = require("playwright"), fs = require("fs"), { execFileSync } = require("child_process");
const [, , out, tmp, a, b, stage, seed, H = "720"] = process.argv, url = process.env.URL ?? "http://localhost:5200/", h = +H, W = Math.round((h * 16) / 9), jobs = 4;
const open = async () => {
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 640, height: 360 } }); p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.addInitScript(() => localStorage.setItem("garvendo.v2", JSON.stringify({ taught: true }))); await p.goto(url + "#hold"); await p.waitForFunction("window.garvendo?.app.screen", null, { polling: 100 });
  await p.evaluate(([a, b, stage, seed, W, h]) => { const g = window.garvendo, app = g.app; app.hold = true; app.pick = { chars: [a, b], skins: [0, 0], stage, level: 4 }; app.begin("cpu"); app.match.cpus = [g.createCpu(0, seed, g.STYLES[4]), g.createCpu(1, seed + 100, g.STYLES[4])]; app.target = () => [W, h]; }, [+a, +b, +stage, +seed, W, h]);
  return [br, p];
};
(async () => {
  fs.mkdirSync(tmp, { recursive: true }); const [br, p] = await open();
  const wav = await p.evaluate(async () => {
    const g = window.garvendo, app = g.app, sr = 44100, oc = new OfflineAudioContext(2, sr * 240, sr); let now = 0; Object.defineProperty(oc, "currentTime", { get: () => now }); Object.defineProperty(oc, "state", { get: () => "running" }); Object.defineProperty(oc, "resume", { value: async () => {} });
    const real = window.setInterval, ctx = window.AudioContext; window.setInterval = () => 0; window.AudioContext = function () { return oc; }; app.audio.ctx = null; app.audio.songs.clear(); app.audio.now = null; app.audio.wake(); window.setInterval = real; window.AudioContext = ctx; for (let i = 0; i < 400 && (!app.audio.fx || !app.audio.now); i++) await new Promise((r) => setTimeout(r, 100));
    let n = 0; while (!app.screen && n < 14000) { now = n / 60; app.tick(); n++; }
    const buf = await oc.startRendering(), len = Math.floor((n / 60) * sr), L = buf.getChannelData(0), R = buf.getChannelData(1), o = new Int16Array(len * 2); for (let i = 0; i < len; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    let s = ""; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { n, pcm: btoa(s) };
  }); await br.close(); fs.writeFileSync(`${tmp}/a.pcm`, Buffer.from(wav.pcm, "base64")); const n = +(process.env.FRAMES ?? wav.n); console.log("frames", wav.n, "->", n);
  await Promise.all([...Array(jobs)].map(async (_, k) => {
    const [bx, q] = await open(), from = Math.floor((n * k) / jobs), to = Math.floor((n * (k + 1)) / jobs);
    await q.evaluate((m) => { for (let i = 0; i < m; i++) window.garvendo.app.tick(); }, from);
    for (let f = from; f < to; f += 30) { const s = await q.evaluate(async (m) => { const app = window.garvendo.app, c = document.querySelector("canvas"), r = []; for (let i = 0; i < m; i++) { app.tick(); app.draw(); r.push(c.toDataURL("image/jpeg", 0.95).slice(23)); } return r; }, Math.min(30, to - f)); s.forEach((x, i) => fs.writeFileSync(`${tmp}/${String(f + i).padStart(6, "0")}.jpg`, Buffer.from(x, "base64"))); }
    await bx.close();
  }));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", `${tmp}/%06d.jpg`, "-f", "s16le", "-ar", "44100", "-ac", "2", "-i", `${tmp}/a.pcm`, "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out]); console.log(out);
})();
