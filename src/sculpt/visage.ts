import { BUILD, rest } from "./rest.ts";
import type { P3 } from "./sdf.ts";
export type Face = { k: number; iris: readonly [number, number, number]; lift?: P3 };
export const FACES: Face[] = [{ k: 1.14, iris: [0.09, 0.13, 0.15] }, { k: 1.26, iris: [0.12, 0.055, 0.02] }, { k: 1.02, iris: [0.2, 0.12, 0.03] }, { k: 1.1, iris: [0.24, 0.22, 0.17] }];
export const EYE: P3 = [6.55, 0.1, 3.15], EYE_R = 1.2;
export const eyeOf = (ch: number): readonly [number, number, number, number] => { const h = rest(BUILD[ch]).head, k = FACES[ch].k; return [h[0] + EYE[0] * k, h[1] + EYE[1] * k, EYE[2] * k, EYE_R * k]; };
