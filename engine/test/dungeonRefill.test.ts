/**
 * CONFIRMADO no manual oficial: "At the end of every turn, if any of the six spaces for
 * cards in the Dungeon Row are empty, refill them with new cards from the Dungeon Deck. If
 * any of the cards drawn have a Dragon Attack symbol, the dragon attacks! (But only once, no
 * matter how many Dragon Attack symbols were revealed.)" E o efeito de chegada vale ao
 * revelar, antes do ataque.
 */
import { describe, expect, it } from "vitest";
import { BOARD } from "../src/board.js";
import { GameEngine } from "../src/game.js";

function table() {
  const game = new GameEngine(
    [
      { id: "a", name: "Ana" },
      { id: "b", name: "Bia" },
    ],
    () => 0.5,
  );
  const [me] = game.state.players;
  Object.assign(me, { hand: [], clank: 0 });
  me.resources = { skill: 20, swords: 20, boots: 0 };
  game.state.dungeonRow.slots = ["lucky-coin", "sneak", "ladder", "kobold", "swagger", "pickaxe"];
  return { game, me };
}

const attacks = (game: GameEngine) => game.state.events.filter((e) => e.type === "dragonAttacked").length;

describe("reposição da Masmorra", () => {
  it("a posição fica vazia até o fim do turno", () => {
    const { game } = table();
    game.state.dungeonRow.drawPile = ["ogre"];
    game.acquireCard("a", 0);
    expect(game.state.dungeonRow.slots[0]).toBeNull();
    expect(attacks(game)).toBe(0);
    game.endTurn("a");
    expect(game.state.dungeonRow.slots[0]).toBe("ogre");
    expect(attacks(game)).toBe(1);
  });

  it("várias cartas com o dragão reveladas juntas causam um ataque só", () => {
    const { game } = table();
    game.state.dungeonRow.drawPile = ["ogre", "orc-grunt", "belcher"];
    game.acquireCard("a", 0);
    game.acquireCard("a", 1);
    game.fightMonster("a", 3);
    const before = attacks(game);
    game.endTurn("a");
    expect(attacks(game) - before).toBe(1);
    expect(game.state.dungeonRow.slots).not.toContain(null);
  });

  it("os efeitos de chegada acontecem antes do ataque", () => {
    const { game } = table();
    game.state.dungeonRow.drawPile = ["ogre", "overlord"];
    game.acquireCard("a", 0);
    game.acquireCard("a", 1);
    game.state.events.length = 0;
    game.endTurn("a");
    const types = game.state.events.map((e) => e.type);
    expect(types.indexOf("clankChanged")).toBeGreaterThanOrEqual(0);
    expect(types.indexOf("clankChanged")).toBeLessThan(types.indexOf("dragonAttacked"));
  });

  it("o Clank! da chegada no fim do turno não vira Skill de Ostentação", () => {
    const { game, me } = table();
    me.hand = ["swagger"];
    game.playCard("a", "swagger");
    game.state.dungeonRow.drawPile = ["overlord"];
    game.acquireCard("a", 0);
    game.endTurn("a");
    expect(me.resources.skill).toBe(0);
  });

  it("sair da masmorra também encerra o turno e repõe a fileira", () => {
    const { game, me } = table();
    game.state.dungeonRow.drawPile = ["sneak"];
    game.acquireCard("a", 0);
    Object.assign(me, { roomId: BOARD.entranceRoomId, artifactsCarried: 1 });
    game.leaveDungeon("a");
    expect(game.state.dungeonRow.slots[0]).toBe("sneak");
  });
});
