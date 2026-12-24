export const U = 100;
export const STAGE = { left: 200 * U, right: 2400 * U, center: 1300 * U, start: 260 * U };
export const ROPE = { rest: 620 * U, min: 230 * U, max: 960 * U, give: 40, reel: 190 * U, pay: 90 * U, out: 330 * U, hot: 26, hotMax: 75, cut: 150, slack: 60 * U, flat: 120 * U, wave: 2600, gap: 85 * U, stand: 105 * U, haul: 14 * U, late: 6, near: 16 * U, dmg: 32, back: 1150, lift: 1100, fling: 300 * U, over: 230 * U, behind: 170 * U, flingT: [38, 35], flingUp: [1480, 1380] };
export const RULE = {
  hp: 1000, seconds: 75, winsNeeded: 2, buffer: 7, together: 4, dashWindow: 12, prejump: 4, gravity: 78, landing: 3,
  counterDamage: 118, counterStun: 4, chip: 6,
  scale: [100, 88, 75, 63, 52, 43, 35, 29, 24, 20, 17, 15, 13, 12, 11, 10], comboMax: 16, comboFrames: 540, juggleMax: 9, airHits: 4, reins: 2, sink: 5, slam: 1500, superFloor: 55, finale: 16,
  counterPull: 12, failPull: 7, down: 26, rise: 18, wakeThrowInv: 7, techWindow: 10, blockRunLimit: 95, entrance: 132, intro: 100, ko: 170, setLife: 420, room: 22, lying: 46, crash: 1100, crashDmg: 34,
};
export const AIR = { high: 120 * U, knock: 640, carry: 1000, lunge: 3, near: 96 * U, speed: 2200, spike: [760, 900] };
export const HOISTS = [{ peak: 18, slam: 28 }, { peak: 24, slam: 36 }, { peak: 15, slam: 24 }, { peak: 18, slam: 28 }] as const, SHORTEST = 20;
export const SPINS = [{ t: 44, turn: 48, r: [90, 285], over: false }, { t: 54, turn: 80, r: [90, 240], over: false }, { t: 32, turn: 48, r: [80, 205], over: false }, { t: 32, turn: 16, r: [96, 185], over: true }] as const;
