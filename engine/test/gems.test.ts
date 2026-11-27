/**
 * Gemas — conferido na arte das cinco cartas: o texto central "Draw a card" vale ao
 * JOGAR; a faixa de baixo "ACQUIRE +2 Clank!" é o que acontece ao ADQUIRIR.
 * Bug relatado em playtest: a carta era comprada já no momento da aquisição.
 */
import { describe, expect, it } from "vitest";
import { getCard } from "../src/cards.js";
import { GameEngine } from "../src/game.js";

const GEMS = ["sapphire", "emerald", "ruby", "diamond", "dragons-eye"];

function setup() {
  const game = new GameEngine(
    [
      { id: "p1", name: "A" },
      { id: "p2", name: "B" },
    ],
    () => 0.5,
  );
  const player = game.currentPlayer;
  player.clank = 0;
  player.roomId = "room-36"; // Profundezas, exigida pelo Olho de Dragão
  player.resources.skill = 20;
  game.state.dungeonRow.drawPile.unshift("sneak"); // a reposição não dispara o dragão
  return { game, player };
}

describe.each(GEMS)("gema %s", (gem) => {
  it("ao adquirir: só +2 Clank!, sem comprar carta", () => {
    const { game, player } = setup();
    game.state.dungeonRow.slots[0] = gem;
    const hand = [...player.hand];
    const drawPile = player.drawPile.length;

    game.acquireCard("p1", 0);

    expect(player.clank).toBe(2);
    expect(player.hand).toEqual(hand);
    expect(player.drawPile).toHaveLength(drawPile);
    expect(player.discardPile).toContain(gem);
  });

  it("ao jogar: compra 1 carta e não gera Clank!", () => {
    const { game, player } = setup();
    player.hand = [gem];
    player.drawPile = ["scramble", "burgle"];

    game.playCard("p1", gem);

    expect(player.hand).toEqual(["scramble"]);
    expect(player.clank).toBe(0);
    expect(player.playedThisTurn).toEqual([gem]);
  });

  it("a descrição em português separa o que é de adquirir e o que é de jogar", () => {
    expect(getCard(gem).descriptionPt).toMatch(/ao adquirir, ganhe 2 clank!\./i);
    expect(getCard(gem).descriptionPt).toMatch(/ao jogar, compre 1 carta/i);
  });
});
