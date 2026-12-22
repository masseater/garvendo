const { chromium } = require("playwright"), fs = require("fs"), dir = process.argv[2], names = ["odel", "brunn", "tecka", "savo"];
const save = (n, u) => fs.writeFileSync(`${dir}/${n}.jpg`, Buffer.from(u.split(",")[1], "base64"));
const one = async (ch) => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 600 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); await p.goto("http://localhost:5200/sheet.html"); await p.waitForFunction("window.ready", null, { polling: 100 });
  const jpg = (e) => p.evaluate(`(async()=>{const u=${e};const i=new Image();i.src=u;await i.decode();const c=document.createElement("canvas");c.width=i.width;c.height=i.height;c.getContext("2d").drawImage(i,0,0);return c.toDataURL("image/jpeg",.9)})()`);
  save(names[ch] + "-normals", await jpg(`sheet(${ch},["5A","2A","5B","2B","6B","jA","jB","T"],360,232,${(ch + 1) % 4})`)); save(names[ch] + "-specials", await jpg(`sheet(${ch},["5C","6C","2C","4C","SP","5E","6E","4E"],360,232,${(ch + 1) % 4})`)); save(names[ch] + "-states", await jpg(`states(${ch},330,240)`)); await b.close(); };
Promise.all([0, 1, 2, 3].map(one));
