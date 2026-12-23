import type { Body } from "./kit.ts";
import { gozu } from "./gozu.ts";
import { itachi } from "./itachi.ts";
import { mozu } from "./mozu.ts";
import { yomi } from "./yomi.ts";
export type { Body } from "./kit.ts";
export const BODIES: (() => Body)[] = [mozu, gozu, itachi, yomi];
export const sculpt = (i: number): Body => BODIES[i]();
