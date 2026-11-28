/**
 * Regras conferidas no manual oficial e nas fotos das cartas. Cada bloco nasceu de um
 * defeito (ADR 0001, itens 11, 13 e 15).
 */
import { describe, expect, it } from "vitest";
import { GameEngine } from "../src/game.js";
import { computeFinalScores } from "../src/scoring.js";
import { HEALTH_TRACK_SIZE } from "../src/types.js";

function setup() {
  const game = new GameEngine(
    [
      { id: "p1", name: "A" },
      { id: "p2", name: "B" },
    ],
    () => 0.5,
  );
  game.state.dungeonRow.slots = [null, null, null, null, null, null];
  return { game, a: game.state.players[0] };
}

describe("teleporte de carta é efeito de JOGAR, não de comprar", () => {
  it("comprar o Invocador dos Antigos não teleporta", () => {
    const { game, a } = setup();
    a.resources.skill = 4;
    game.state.dungeonRow.slots[0] = "invoker-of-the-ancients";
    game.acquireCard("p1", 0);
    expect(game.state.pending).toBeNull();
    expect(a.discardPile).toContain("invoker-of-the-ancients");
  });

  it("comprar a Varinha de Retorno carregando um artefato também não", () => {
    const { game, a } = setup();
    a.resources.skill = 5;
    a.artifactsCarried = 1;
    game.state.dungeonRow.slots[0] = "wand-of-recall";
    game.acquireCard("p1", 0);
    expect(game.state.pending).toBeNull();
  });
});

describe("túnel com monstro: não dá para escolher um dano que completaria a trilha", () => {
  /** room-28 → room-31 tem um monstro. */
  function atMonsterTunnel(health: number, swords: number) {
    const { game, a } = setup();
    Object.assign(a, { roomId: "room-28", damage: HEALTH_TRACK_SIZE - health });
    Object.assign(a.resources, { boots: 1, swords });
    return { game, a };
  }

  it("recusa a passagem sem cobrar Boots nem Swords, e sem entrar na sala", () => {
    const { game, a } = atMonsterTunnel(1, 0);
    expect(() => game.movePlayer("p1", "room-31")).toThrow(/dano que completaria/i);
    expect(a).toMatchObject({ roomId: "room-28", damage: HEALTH_TRACK_SIZE - 1, knockedOut: false });
    expect(a.resources).toMatchObject({ boots: 1, swords: 0 });
    expect(game.state.events.filter((e) => e.type === "playerMoved")).toEqual([]);
  });

  it("com Swords suficientes, passa mesmo com 1 de vida", () => {
    const { game, a } = atMonsterTunnel(1, 5);
    game.movePlayer("p1", "room-31");
    expect(a).toMatchObject({ roomId: "room-31", damage: HEALTH_TRACK_SIZE - 1 });
  });

  it("aceita o dano que deixa ao menos 1 de vida", () => {
    const { game, a } = atMonsterTunnel(2, 0);
    game.movePlayer("p1", "room-31");
    expect(a).toMatchObject({ roomId: "room-31", damage: HEALTH_TRACK_SIZE - 1, knockedOut: false });
  });
});

describe("Olho de Dragão: vale 10 pontos para quem tem a Maestria", () => {
  function scoreWith(cards: string[], overrides: object) {
    const { game, a } = setup();
    Object.assign(a, { hand: [], drawPile: [], playedThisTurn: [], discardPile: cards, gold: 0, points: 7 }, overrides);
    return computeFinalScores(game.state.players)[a.id];
  }
  const escaped = { hasLeftDungeon: true, artifactsCarried: 1 };

  it("soma 10 a quem escapou com um artefato (7 do artefato + 20 de Maestria + 10)", () => {
    expect(scoreWith(["dragons-eye"], escaped)).toBe(37);
  });

  it("não soma a quem ficou na masmorra", () => {
    expect(scoreWith(["dragons-eye"], { hasLeftDungeon: false, artifactsCarried: 1 })).toBe(7);
  });

  it("cada cópia vale os seus 10", () => {
    expect(scoreWith(["dragons-eye", "dragons-eye"], escaped)).toBe(47);
  });
});
