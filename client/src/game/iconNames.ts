/**
 * Os ícones que o jogo tem. Cada nome é um PNG em `src/assets/icons/`, gerado a partir dos
 * desenhos de `scripts/icons/icons.mjs` (`npm run icons`); um teste confere os dois lados.
 */
export const ICON_NAMES = [
  "artifact", "bag", "boots", "bot", "cards", "cart", "check", "clank", "close", "deck",
  "discard", "dragon", "effects", "entrance", "escape", "exhausted", "eye", "footprint",
  "gold", "hand", "heal", "heart", "hourglass", "hurt", "lock", "market", "monkey",
  "monster", "pause", "pickaxe", "reset", "secret", "skill", "skull", "soundLow", "soundOff", "soundOn", "star", "swords",
  "teleport", "tome", "trophy",
] as const;

export type IconName = (typeof ICON_NAMES)[number];
