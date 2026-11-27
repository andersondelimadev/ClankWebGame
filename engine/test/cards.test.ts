import { describe, expect, it } from "vitest";
import { ALL_CARDS, buildStartingDeck, buildDungeonDeck, getCard } from "../src/cards.js";

describe("baralho inicial", () => {
  it("tem exatamente 10 cartas: 6 Burgle, 1 Scramble, 1 Sidestep, 2 Stumble", () => {
    const deck = buildStartingDeck();
    expect(deck).toHaveLength(10);
    expect(deck.filter((id) => id === "burgle")).toHaveLength(6);
    expect(deck.filter((id) => id === "scramble")).toHaveLength(1);
    expect(deck.filter((id) => id === "sidestep")).toHaveLength(1);
    expect(deck.filter((id) => id === "stumble")).toHaveLength(2);
  });

  it("Burgle dá 1 skill e Stumble não dá recurso nenhum (só Clank)", () => {
    expect(getCard("burgle").playEffects).toEqual({ skill: 1 });
    expect(getCard("stumble").playEffects).toEqual({ clank: 1 });
  });
});

describe("dungeon deck (Clank! jogo base)", () => {
  it("constrói um monte não vazio a partir das contagens definidas", () => {
    const deck = buildDungeonDeck();
    expect(deck.length).toBeGreaterThan(0);
  });

  it("getCard lança erro pra id desconhecido", () => {
    expect(() => getCard("carta-que-nao-existe")).toThrow();
  });
});

describe("decisões pendentes", () => {
  it("nenhuma carta pede descarte junto com escolha ou teleporte (só cabe uma pendência por vez)", () => {
    const conflicting = Object.values(ALL_CARDS).filter(
      (c) => c.discardToDrawCount && (c.playChoices || c.grantsTeleport || c.teleportWhen),
    );
    expect(conflicting.map((c) => c.id)).toEqual([]);
  });
});
