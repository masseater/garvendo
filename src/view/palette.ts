export type Rgb = readonly [number, number, number];
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const INK = hex("#0c0a0a"), PAPER = hex("#dcd3c2"), LAMP_C = hex("#ff8a2b"), RUST = hex("#b5161b"), SEA = hex("#2f7a68"), OCHRE = hex("#e2872f"), SLATE = hex("#6f7a68"), SKIN = hex("#e9b98a"), SKIN2 = hex("#c98a5c"), WOOD = hex("#a9713c"), BONE = hex("#f6eed8"), MADDER = hex("#8e2f35"), SOOT = hex("#3a332c"), IRON = hex("#59584e"), CREAM = hex("#e6d3a6"), MOSS = hex("#8f9a5b"), CLAY = hex("#d97b4a"), DUSK = hex("#6b8a94");
export type Dress = { main: Rgb; sub: Rgb; accent: Rgb; skin: Rgb; hair: Rgb; shadow: Rgb };
export const DRESS: Dress[][] = [
  [{ main: SEA, sub: CREAM, accent: OCHRE, skin: SKIN, hair: hex("#b5532a"), shadow: hex("#0b4a40") }, { main: hex("#c9a04a"), sub: SEA, accent: RUST, skin: SKIN, hair: SOOT, shadow: hex("#4f4a14") }],
  [{ main: RUST, sub: CREAM, accent: SOOT, skin: hex("#dba06f"), hair: SOOT, shadow: hex("#8a3312") }, { main: hex("#5f7d55"), sub: CREAM, accent: MADDER, skin: hex("#dba06f"), hair: hex("#d8cfb4"), shadow: hex("#2c4a26") }],
  [{ main: hex("#e0a02c"), sub: SOOT, accent: RUST, skin: SKIN, hair: hex("#2c241d"), shadow: hex("#6a5208") }, { main: hex("#d9d2bb"), sub: MADDER, accent: SEA, skin: SKIN2, hair: hex("#a83f22"), shadow: hex("#51504a") }],
  [{ main: MADDER, sub: BONE, accent: OCHRE, skin: BONE, hair: hex("#cfc8b2"), shadow: hex("#34113a") }, { main: hex("#4d5b4a"), sub: hex("#f0d58c"), accent: RUST, skin: BONE, hair: SOOT, shadow: hex("#1d2a33") }],
];
