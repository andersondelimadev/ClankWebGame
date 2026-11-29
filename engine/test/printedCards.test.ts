/**
 * O que está IMPRESSO em cada carta, transcrito das fotos das cartas físicas
 * (`client/src/assets/cards`). Se o jogo discordar desta tabela, a carta está errada.
 * Os efeitos escritos em texto (condições, escolhas) são testados em `cardEffects.test.ts`.
 */
import { describe, expect, it } from "vitest";
import { ALL_CARDS, getCard } from "../src/cards.js";
import type { CardEffects } from "../src/types.js";

interface Printed {
  /** Canto inferior direito: Skill para comprar, ou Swords para vencer. */
  cost?: number;
  /** Hexágono verde; "?" quando o valor depende da partida. */
  vp?: number | "?";
  /** Recursos ao jogar: ícones do canto e o que o texto dá sem condição. */
  play?: CardEffects;
  /** Faixa ACQUIRE, texto DEFEAT ou USE sem escolha. */
  get?: CardEffects;
  /** Símbolo de ataque do dragão na borda direita. */
  dragon?: true;
  deep?: true;
  danger?: true;
  /** Ícone de pessoa no canto: Companheiro. */
  companion?: true;
  gem?: true;
}

const gem = (cost: number, vp: number | "?"): Printed => ({ cost, vp, gem: true, dragon: true, play: { drawCards: 1 }, get: { clank: 2 } });

const PRINTED: Record<string, Printed> = {
  burgle: { play: { skill: 1 } },
  scramble: { play: { skill: 1, boots: 1 } },
  sidestep: { play: { boots: 1 } },
  stumble: { play: { clank: 1 } },

  mercenary: { cost: 2, companion: true, play: { skill: 1, swords: 2 } },
  explore: { cost: 3, play: { skill: 2, boots: 1 } },
  "secret-tome": { cost: 7, vp: 7 },
  goblin: { cost: 2, get: { gold: 1 } },

  "amulet-of-vigor": { cost: 7, vp: 3, play: { skill: 4 }, get: { heal: 1 } },
  apothecary: { cost: 3, vp: 2, companion: true },
  archaeologist: { cost: 2, vp: 1, companion: true, play: { drawCards: 1 } },
  "boots-of-swiftness": { cost: 5, vp: 3, play: { boots: 3 }, get: { boots: 1 } },
  "bracers-of-agility": { cost: 5, vp: 2, play: { drawCards: 2 } },
  brilliance: { cost: 6, play: { drawCards: 3 } },
  "cleric-of-the-sun": { cost: 3, vp: 1, companion: true, play: { skill: 2, swords: 1 }, get: { heal: 1 } },
  "dead-run": { cost: 3, play: { boots: 2, clank: 2 } },
  diamond: gem(8, 8),
  "dragons-eye": { ...gem(5, "?"), deep: true },
  "dwarven-peddler": { cost: 4, vp: "?", companion: true, play: { boots: 1, gold: 2 } },
  "elven-boots": { cost: 4, vp: 2, play: { skill: 1, boots: 1, drawCards: 1 } },
  "elven-cloak": { cost: 4, vp: 2, play: { skill: 1, clank: -2, drawCards: 1 } },
  "elven-dagger": { cost: 4, vp: 2, play: { skill: 1, swords: 1, drawCards: 1 } },
  emerald: gem(5, 5),
  "flying-carpet": { cost: 6, vp: 2, play: { boots: 2 } },
  "gem-collector": { cost: 4, vp: 2, companion: true, play: { skill: 2, clank: -2 } },
  "invoker-of-the-ancients": { cost: 4, vp: 1, companion: true, play: { clank: 1 } },
  "kobold-merchant": { cost: 3, vp: 1, companion: true, play: { gold: 2 } },
  "lucky-coin": { cost: 1, vp: 1, play: { skill: 1, clank: 1, drawCards: 1 } },
  "master-burglar": { cost: 3, vp: 2, companion: true, play: { skill: 2 } },
  "mister-whiskers": { cost: 1, vp: 1, companion: true, dragon: true },
  "monkey-bot-3000": { cost: 5, vp: 1, companion: true, dragon: true, play: { clank: 3, drawCards: 3 } },
  "mountain-king": { cost: 6, vp: 3, companion: true, play: { skill: 2, swords: 1, boots: 1 } },
  "move-silently": { cost: 3, play: { boots: 2, clank: -2 } },
  pickaxe: { cost: 4, vp: 2, play: { swords: 2, gold: 2 } },
  "queen-of-hearts": { cost: 6, vp: 3, companion: true, play: { skill: 3, swords: 1 } },
  "rebel-captain": { cost: 3, vp: 1, companion: true, play: { skill: 2 } },
  "rebel-miner": { cost: 2, vp: 1, companion: true, play: { gold: 2 } },
  "rebel-scout": { cost: 3, vp: 1, companion: true, play: { boots: 2 } },
  "rebel-soldier": { cost: 2, vp: 1, companion: true, play: { swords: 2 } },
  ruby: gem(6, 6),
  sapphire: gem(4, 4),
  "scepter-of-the-ape-lord": { cost: 3, vp: 3, play: { skill: 3, clank: 3 } },
  search: { cost: 4, play: { skill: 2, boots: 1 } },
  "silver-spear": { cost: 3, vp: 2, play: { swords: 3 }, get: { swords: 1 } },
  "singing-sword": { cost: 5, vp: 2, dragon: true, play: { skill: 3, swords: 2, clank: 1 } },
  "sleight-of-hand": { cost: 2 },
  sneak: { cost: 2, play: { skill: 1, boots: 1, clank: -2 } },
  swagger: { cost: 2, play: { boots: 1 } },
  tattle: { cost: 3, play: { skill: 2 } },
  "the-duke": { cost: 5, vp: "?", companion: true, play: { skill: 2, swords: 2 } },
  "treasure-hunter": { cost: 3, vp: 1, companion: true, play: { skill: 2, swords: 2 } },
  "treasure-map": { cost: 6, play: { gold: 5 } },
  "tunnel-guide": { cost: 1, vp: 1, companion: true, play: { swords: 1, boots: 1 } },
  "underworld-dealing": { cost: 1 },
  "wand-of-recall": { cost: 5, vp: 1, play: { skill: 2 } },
  "wand-of-wind": { cost: 6, vp: 3 },
  wizard: { cost: 6, vp: "?", companion: true, play: { skill: 3 } },

  "dragon-shrine": { cost: 4, danger: true },
  ladder: { cost: 3, get: { boots: 2 } },
  shrine: { cost: 2 },
  teleporter: { cost: 4 },
  "the-vault": { cost: 3, deep: true, dragon: true, get: { gold: 5, clank: 3 } },

  "animated-door": { cost: 1, dragon: true, get: { boots: 1 } },
  belcher: { cost: 2, dragon: true, get: { gold: 4, clank: 2 } },
  "cave-troll": { cost: 4, dragon: true, deep: true, get: { gold: 3, drawCards: 2 } },
  "crystal-golem": { cost: 3, get: { skill: 3 } },
  kobold: { cost: 1, danger: true, dragon: true, get: { skill: 1 } },
  ogre: { cost: 3, dragon: true, get: { gold: 5 } },
  "orc-grunt": { cost: 2, dragon: true, get: { gold: 3 } },
  overlord: { cost: 2, get: { drawCards: 2 } },
  watcher: { cost: 3, get: { gold: 3 } },
};

describe("cartas impressas", () => {
  it("a tabela cobre exatamente as cartas do jogo", () => {
    expect(Object.keys(PRINTED).sort()).toEqual(Object.keys(ALL_CARDS).sort());
  });

  it.each(Object.entries(PRINTED))("%s confere com a foto", (id, printed) => {
    const card = getCard(id);
    expect({
      cost: card.skillCost ?? card.swordCost,
      vp: card.points,
      play: card.playEffects ?? {},
      get: card.acquireEffects ?? {},
      dragon: card.triggersDragonAttack ?? false,
      deep: card.requiresRoomFlag === "isDepths",
      danger: card.isDanger ?? false,
      companion: card.isCompanion ?? false,
      gem: card.isGem ?? false,
    }).toEqual({
      cost: printed.cost,
      // "?" não é um valor fixo: a pontuação variável é testada à parte.
      vp: printed.vp === "?" ? undefined : printed.vp,
      play: printed.play ?? {},
      get: printed.get ?? {},
      dragon: printed.dragon ?? false,
      deep: printed.deep ?? false,
      danger: printed.danger ?? false,
      companion: printed.companion ?? false,
      gem: printed.gem ?? false,
    });
  });
});
