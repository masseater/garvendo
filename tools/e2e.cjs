const { chromium } = require("playwright"), fs = require("fs");
const url = process.argv[2] ?? "http://localhost:5200/", out = process.argv[3], shots = process.argv[4];
const section = async (name, taught, body) => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 960, height: 540 } }), errors = [], steps = [], t0 = Date.now();
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") { const t = m.text(); if (!/GPU stall due to ReadPixels|Automatic fallback to software/.test(t)) errors.push(t); } }); p.on("pageerror", (e) => errors.push(String(e.stack)));
  if (taught) await p.addInitScript(() => { if (!localStorage.getItem("garvendo.v1")) localStorage.setItem("garvendo.v1", JSON.stringify({ taught: true })); });
  await p.goto(url + "#hold"); await p.waitForFunction("window.garvendo?.app.screen", null, { timeout: 30000, polling: 100 });
  const ev = (f, ...a) => p.evaluate(`(${f})(window.garvendo.app, ...${JSON.stringify(a)})`), run = (n = 3) => ev("(a,n)=>{for(let i=0;i<n;i++)a.tick()}", n);
  const press = async (...codes) => { await run(2); for (const c of codes) { await p.keyboard.down(c); await run(3); await p.keyboard.up(c); await run(3); } };
  const see = async (what, sel, text) => { const s = await p.evaluate(([q, t]) => { const e = document.querySelector(q); return e && (!t || e.textContent.includes(t)) ? e.textContent.slice(0, 60) : null; }, [sel, text]); if (s === null) throw new Error(`${name}: ${what} が出ない (${sel} ${text ?? ""})`); steps.push(what); if (shots) { await ev("(a)=>a.draw()"); await p.screenshot({ path: `${shots}/${name}-${steps.length}.png` }); } };
  const pick = async (id) => { const n = await p.evaluate((id) => { const r = [...document.querySelectorAll(".row[data-id]")]; return [r.findIndex((e) => e.dataset.id === id), r.findIndex((e) => e.classList.contains("on"))]; }, id); if (n[0] < 0) throw new Error(`${name}: 項目 ${id} が無い`); for (let i = n[1]; i < n[0]; i++) await press("KeyS"); for (let i = n[1]; i > n[0]; i--) await press("KeyW"); };
  const go = async (id) => { await pick(id); await press("Enter"); };
  const robots = (levels) => ev(`(a,levels)=>{const g=window.garvendo,cp=levels.map((l,i)=>l===null?null:g.createCpu(i,Math.floor(performance.now())+i*7,{...g.STYLES[l]})),bits=[["R",1],["L",2],["D",8],["U",4]];const I=g.IN,map=[["U",I.U],["D",I.D],["L",I.L],["R",I.R],["A",I.A],["B",I.B],["C",I.C],["E",I.E]];let n=0;while(!a.screen&&n++<40000){a.input.down.clear();cp.forEach((c,i)=>{if(!c)return;const v=c.next(a.world);for(const [k,b] of map)if(v&b)a.input.down.add(a.input.keys[i][k][0]);});a.tick();}a.input.down.clear();for(let i=0;i<4;i++)a.tick();return n}`, levels);
  const over = async (levels) => { const n = await robots(levels); if (n >= 40000) throw new Error(`${name}: 試合が終わらない`); await see("試合の結果", "#res"); return p.evaluate(() => document.querySelector("#res h1").textContent); };
  let fail = null; try { await body({ p, ev, run, press, see, pick, go, over, steps }); } catch (e) { fail = e.message; }
  await b.close(); return { name, ok: !fail && !errors.length, fail, errors, steps, seconds: Math.round((Date.now() - t0) / 1000) };
};
const confirm = async (t, id, n) => { await t.go(id); await t.see("人を選ぶ", "#pick"); for (let i = 0; i < n; i++) await t.press("Enter"); };
const all = [
  ["手ほどき", false, async (t) => {
    await t.see("題字", "#title", "手ほどき"); await t.press("Enter"); const plan = [["KeyG", 60], ["KeyA+KeyJ", 1], ["KeyS+KeyG", 60], ["KeyA+KeyJ", 60], ["KeyT", 30]];
    for (let i = 0; i < 5; i++) { await t.see(`手ほどき ${i + 1}`, "#task", `${i + 1}/5`); const n = await t.ev(`(a,i,keys,gap)=>{let n=0;while(a.kind==="teach"&&a.lesson===i&&n++<9000){const g=window.garvendo;a.input.down.clear();const k=keys.split("+"),f=a.world.p[0];if(gap===1){a.input.down.add(k[0]);if(f.st===6)a.input.down.add(k[1]);}else if(i===4?g.superReady(a.world,f)&&n%gap<3:n%gap<3)for(const q of k)a.input.down.add(q);else if(k.length>1&&i===2)a.input.down.add(k[0]);a.tick();}a.input.down.clear();return n}`, i, plan[i][0], plan[i][1]); if (n >= 9000) throw new Error(`手ほどき ${i + 1} が終わらない`); }
    await t.over([4, null]); await t.go("again"); await t.over([4, null]); await t.go("title"); await t.see("題字へ戻る", "#title");
  }],
  ["勝ち抜き", true, async (t) => {
    await confirm(t, "ladder", 1); let lost = 0;
    for (let r = 0, n = 0; r < 6 && n < 30; n++) { await t.see(`${r + 1}人目の紹介`, "#card", `${r + 1}人目`); await t.press("Enter"); const w = await t.over([n === 0 ? null : 4, null]); if (w === "カチ") { await t.go("next"); r++; } else { lost++; await t.go("again"); } }
    if (!lost) throw new Error("負けを確かめていない"); await t.see("勝ち抜いた後", "#res", "6人を倒した"); await t.go("title"); await t.see("題字へ戻る", "#title");
  }],
  ["CPU戦", true, async (t) => {
    await confirm(t, "cpu", 4); const lose = await t.over([null, null]); if (lose !== "マケ") throw new Error("棒立ちで負けない: " + lose); await t.see("負けた理由", "#res", "決め手"); await t.go("again"); await t.over([4, null]); await t.go("watch"); await t.over([null, null]); await t.see("再生の一致", "#res", "最後の状態まで一致した"); await t.go("title"); await t.go("replays"); await t.see("記録の一覧", "#list", "CPU戦"); await t.press("Enter"); await t.run(200); await t.press("Escape"); await t.see("再生中の一時停止", "#stop"); await t.pick("speed"); await t.press("KeyD", "KeyD", "KeyD"); await t.go("resume"); await t.over([null, null]); await t.go("title"); await t.go("cpu"); await t.press("Enter", "KeyG", "KeyG"); await t.see("選ぶ途中で戻る", "#title");
    await confirm(t, "cpu", 4); await t.run(200); await t.press("Escape"); await t.go("restart"); await t.run(200); await t.press("Escape"); await t.go("change"); await t.see("選び直す", "#pick"); await t.press("Escape"); await t.see("題字へ戻る", "#title");
  }],
  ["2人対戦", true, async (t) => { await confirm(t, "versus", 3); await t.over([3, 4]); await t.go("again"); await t.over([4, 3]); await t.go("change"); await t.see("選び直す", "#pick"); for (let i = 0; i < 3; i++) await t.press("Enter"); await t.run(150); await t.press("Backspace"); await t.see("2P の一時停止", "#stop"); await t.go("title"); await t.see("題字へ戻る", "#title"); }],
  ["稽古", true, async (t) => {
    await confirm(t, "train", 3); await t.run(60); await t.see("数値の欄", "#train"); await t.press("KeyG"); await t.run(60); await t.see("技の数値", "#train", "発生 / 持続 / 硬直");
    await t.press("Digit2", "Digit2", "Digit5", "Digit6", "Digit6", "Digit5", "Digit3"); await t.see("記録中", "#train", "記録中"); await t.press("KeyG", "KeyD", "KeyF"); await t.run(30); await t.press("Digit3"); await t.run(120); await t.see("記録を再生", "#train", "記録を再生"); await t.press("Digit1");
    for (let i = 0; i < 8; i++) { await t.press("Escape"); await t.pick("dummy"); await t.press("KeyD"); await t.go("resume"); await t.run(260); await t.see(`相手の動き ${i + 1}`, "#train", "相手:"); if (await t.ev("(a)=>a.train.dummy") === 5) { await t.run(700); await t.press("Escape"); await t.go("keep"); await t.run(200); await t.see("CPU の行動を繰り返す", "#train", "記録を再生"); } }
    await t.press("Escape"); for (const k of ["level", "lamp", "heal", "boxes"]) { await t.pick(k); await t.press("KeyD"); } await t.go("reset"); await t.press("Escape"); await t.go("editor"); await t.see("技の数値を変える", "#stop", "発生"); await t.press("KeyD", "KeyS", "KeyD", "KeyS", "KeyA"); await t.go("export"); await t.press("Escape"); await t.go("undo"); await t.go("done"); await t.run(60); await t.press("Escape"); await t.go("title"); await t.see("題字へ戻る", "#title");
  }],
  ["設定", true, async (t) => {
    await t.go("settings"); await t.see("設定", "#list", "いまの割り当て"); for (const k of ["sfx", "music", "shake", "scale"]) { await t.pick(k); await t.press("KeyA", "KeyD"); } await t.go("p1"); await t.see("割り当て", "#list", "一時停止"); await t.go("bA"); await t.press("KeyZ"); if (await t.ev("(a)=>a.save.keys[0].A[0]") !== "KeyZ") throw new Error("割り当てが変わらない"); await t.go("default"); await t.go("back"); await t.go("p2"); await t.press("Escape"); await t.go("title"); await t.go("replays"); await t.see("記録が無いとき", "#list", "まだ記録がない"); await t.press("Escape"); await t.see("題字へ戻る", "#title");
  }],
  ["計測", true, async (t) => { await t.go("measure"); await t.see("計測中", "#meas", "12秒間"); await t.ev("(a)=>{a.hold=false}"); for (let i = 0; i < 6; i++) { await t.p.waitForTimeout(900); await t.p.keyboard.press("KeyF"); } await t.p.waitForFunction(() => document.querySelector("#meas table"), null, { timeout: 90000, polling: 300 }); await t.ev("(a)=>{a.hold=true}"); await t.see("計測の結果", "#meas", "入力から表示の更新まで"); await t.go("again"); await t.run(5); await t.see("もう一度測る", "#meas", "12秒間"); }],
];
(async () => { const only = process.env.ONLY, todo = all.filter(([n]) => !only || only.split(",").includes(n)), res = []; const work = async () => { for (let j; (j = todo.shift());) res.push(await section(...j)); }; await Promise.all([work(), work(), work(), work()]); for (const r of res) console.log(r.ok ? "OK " : "NG ", r.name, r.steps.length + "段", r.seconds + "秒", r.fail ?? "", r.errors.slice(0, 2).join(" | ")); if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1)); process.exit(res.every((r) => r.ok) ? 0 : 1); })();
