export const U = 100;
export const STAGE = { left: 200 * U, right: 1500 * U, center: 850 * U };
export const LAMP = { height: 420 * U, lowest: 320 * U, lowTime: 300, drop: 1200, rise: 120, min: 40 * U, max: 1660 * U, friction: 8, clampY: 240 * U, dark: 180, gust: 2100, blockShare: 55, yield: 1700, yieldStun: 4, margin: 24 * U };
export const RULE = {
  hp: 1000, seconds: 75, winsNeeded: 2, buffer: 7, together: 4, dashWindow: 12, prejump: 4, gravity: 78, landing: 3,
  shadowDamage: 90, counterDamage: 118, counterStun: 4, chip: 6,
  scale: [100, 90, 78, 67, 57, 48, 41, 35, 30, 26, 22, 19, 16, 14], comboMax: 14, comboFrames: 420, juggleMax: 6, airHits: 3, relights: 2,
  down: 26, rise: 18, wakeThrowInv: 7, techWindow: 10, blockRunLimit: 95, superRatio: 150, intro: 100, ko: 170, setLife: 420,
};
