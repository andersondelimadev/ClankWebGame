/**
 * O painel de leitura mostra `descriptionPt`: ele precisa contar tudo o que a carta faz,
 * inclusive o que acontece ao adquirir, ao revelar e as restrições.
 */
import { describe, expect, it } from "vitest";
import { ALL_CARDS, type CardDefinition } from "../src/index.js";

const RULES: { what: string; applies: (card: CardDefinition) => unknown; words: RegExp }[] = [
  {
    what: "o efeito ao adquirir, vencer ou usar",
    applies: (card) => card.acquireEffects || card.acquireActions,
    words: /adquirir|derrota|ao usar/i,
  },
  { what: "o efeito ao ser revelada", applies: (card) => card.arriveEffects || card.returnsDragonCubes, words: /revelad/i },
  { what: "o ataque do dragão", applies: (card) => card.triggersDragonAttack, words: /ataque/i },
  { what: "o perigo", applies: (card) => card.isDanger, words: /perigo/i },
  { what: "onde pode ser pega", applies: (card) => card.requiresRoomFlag, words: /profundezas|cristal/i },
];

describe("texto das cartas em português", () => {
  it("toda carta tem descrição", () => {
    expect(Object.values(ALL_CARDS).filter((card) => !card.descriptionPt.trim())).toEqual([]);
  });

  it.each(RULES)("a descrição conta $what", ({ applies, words }) => {
    const silent = Object.values(ALL_CARDS).filter((card) => applies(card) && !words.test(card.descriptionPt));
    expect(silent.map((card) => card.id)).toEqual([]);
  });
});
