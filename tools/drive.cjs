const { chromium } = require("playwright"); const fs = require("fs");
const [, , file, W = 1600, H = 900] = process.argv;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +W, height: +H } }); const errs = []; p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); p.on("pageerror", (e) => errs.push(e.stack)); await p.goto(process.env.URL ?? "http://localhost:5200/#hold"); await p.waitForFunction("window.garvendo?.app.screen", null, { timeout: 15000, polling: 100 }); await p.waitForTimeout(1200); await p.waitForFunction("window.garvendo?.app.screen", null, { timeout: 15000, polling: 100 });
await p.evaluate("window.garvendo.app.hold=true");
const key = async (k, n = 3) => { await p.keyboard.down(k); await run(n); await p.keyboard.up(k); await run(2); };
const app = (f, ...a) => p.evaluate(`(${f})(window.garvendo.app, ...${JSON.stringify(a)})`); const run = (n) => p.evaluate((n) => { const a = window.garvendo.app; for (let i = 0; i < n; i++) a.tick(); a.draw(); }, n);
try { await new (Object.getPrototypeOf(async () => {}).constructor)("p", "key", "app", "run", "require", fs.readFileSync(file, "utf8"))(p, key, app, run, require); } catch (e) { console.log("FAIL", e.message); } if (errs.length) console.log("ERRORS", errs.slice(0, 5)); await b.close(); })();
