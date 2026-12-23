const { chromium } = require("playwright");
(async () => {
  const [, , out, taught, ...steps] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on("console", (m) => /vite|GPU stall|fallback/.test(m.text()) || console.log(m.text())); p.on("pageerror", (e) => console.log("ERR", e.stack.slice(0, 900)));
  if (taught === "1") await p.addInitScript(() => localStorage.setItem("garvendo.v2", JSON.stringify({ taught: true })));
  await p.goto((process.env.URL_ ?? "http://localhost:5199/") + "#hold"); await p.waitForFunction("window.garvendo?.app.screen", null, { timeout: 60000 }); let i = 0;
  for (const s of steps) { const r = await p.evaluate(`(()=>{const G=garvendo,a=G.app,t=(n)=>{for(let i=0;i<n;i++)a.tick()}; const r=(${s}); a.draw(); return JSON.stringify(r??null)})()`); await p.screenshot({ path: `${out}-${i++}.jpg`, type: "jpeg", quality: 90 }); console.log(i - 1, r); }
  await b.close();
})();
