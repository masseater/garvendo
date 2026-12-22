export const U = 100;
export const STAGE = { left: 200 * U, right: 1500 * U, center: 850 * U };
export const LAMP = { height: 600 * U, lowest: 430 * U, lowTime: 300, drop: 1400, rise: 150, min: 40 * U, max: 1660 * U, friction: 8, clampY: 330 * U, dark: 240, gust: 2100, blockShare: 55, margin: 10 * U };
export const RULE = {
  hp: 1000, seconds: 75, winsNeeded: 2, buffer: 7, together: 4, dashWindow: 12, prejump: 4, gravity: 78, landing: 3,
  shadowDamage: 72, counterDamage: 118, counterStun: 4, chip: 6,
  scale: [100, 100, 84, 70, 58, 48, 40, 33, 27, 22], comboMax: 9, comboFrames: 260, juggleMax: 3,
  down: 26, rise: 18, wakeThrowInv: 7, techWindow: 10, blockRunLimit: 95, superShadow: 170 * U, intro: 100, ko: 170, setLife: 420,
};
