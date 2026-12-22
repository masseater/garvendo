export const U = 100;
export const STAGE = { left: 200 * U, right: 1500 * U, center: 850 * U };
export const ROPE = { rest: 370 * U, min: 210 * U, max: 600 * U, give: 34, reel: 120 * U, pay: 60 * U, hot: 26, hotMax: 75, cut: 240, slack: 60 * U, flat: 120 * U, wave: 1500, gap: 40 * U, haul: 14 * U, late: 6, near: 16 * U, dmg: 32, back: 940, lift: 1080, fling: 230 * U, flingV: [1720, 1660], flingUp: [1480, 1400] };
export const RULE = {
  hp: 1000, seconds: 75, winsNeeded: 2, buffer: 7, together: 4, dashWindow: 12, prejump: 4, gravity: 78, landing: 3,
  counterDamage: 118, counterStun: 4, chip: 6,
  scale: [100, 90, 78, 67, 57, 48, 41, 35, 30, 26, 22, 19, 16, 14], comboMax: 14, comboFrames: 420, juggleMax: 6, airHits: 3, tugs: 2, snaps: 2,
  counterPull: 12, failPull: 7, down: 26, rise: 18, wakeThrowInv: 7, techWindow: 10, blockRunLimit: 95, intro: 100, ko: 170, setLife: 420, room: 22, lying: 46,
};
