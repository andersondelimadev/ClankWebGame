import { describe, expect, it } from "vitest";
import type { Dangers } from "../src/dangers.js";
import { createDragon, drawCubes } from "../src/dragon.js";
import { GameEngine } from "../src/game.js";
import { createPlayer } from "../src/player.js";
import { HEALTH_TRACK_SIZE } from "../src/types.js";

/** rng fixo em 0: sempre sai o primeiro cubo do saco (os dos jogadores vêm antes dos pretos). */
function game() {
  const g = new GameEngine(
    [
      { id: "p1", name: "A" },
      { id: "p2", name: "B" },
    ],
    () => 0,
  );
  g.state.dungeonRow.slots = [null, null, null, null, null, null];
  for (const p of g.state.players) p.clank = 0;
  g.state.dragon.rageTrackPosition = 1; // 2 cubos por ataque
  return g;
}

const attack = (g: GameEngine) => (g as unknown as { dangers: Dangers }).dangers.dragonAttack();

describe("saco do dragão (sem montar uma partida)", () => {
  it("retira os cubos sorteados e informa o dono de cada um, na ordem", () => {
    const dragon = createDragon(2);
    const player = createPlayer("p1", "A", () => 0);
    player.clank = 1;
    expect(drawCubes(dragon, [player], 3, () => 0)).toEqual(["p1", null, null]);
    expect(player.clank).toBe(0);
    expect(dragon.blackCubesInBag).toBe(22);
  });
});

describe("eventos do jogo", () => {
  it("ataque do dragão: primeiro os cubos sorteados, depois o dano de cada atingido", () => {
    const g = game();
    g.state.players[0].clank = 1;
    attack(g);
    expect(g.state.events).toEqual([
      { type: "dragonAttacked", cubes: ["p1", null] },
      { type: "playerDamaged", playerId: "p1", amount: 1, source: "dragon" },
    ]);
  });

  it("nocaute pelo dragão: dano, nocaute e início da contagem regressiva", () => {
    const g = game();
    g.state.players[0].clank = 1;
    g.state.players[0].damage = HEALTH_TRACK_SIZE - 1;
    attack(g);
    expect(g.state.events.map((e) => e.type)).toEqual([
      "dragonAttacked",
      "playerDamaged",
      "playerKnockedOut",
      "countdownAdvanced",
    ]);
  });

  it("quem já foi nocauteado não leva dano nem gera evento de dano", () => {
    const g = game();
    g.state.players[1].clank = 2;
    g.state.players[1].knockedOut = true;
    attack(g);
    expect(g.state.events).toEqual([{ type: "dragonAttacked", cubes: ["p2", "p2"] }]);
    expect(g.state.players[1].damage).toBe(0);
  });
});

describe("eventos de movimento e salas", () => {
  /** Coloca o jogador da vez ao lado de uma sala e anda até ela. */
  function walk(g: GameEngine, from: string, to: string) {
    const player = g.currentPlayer;
    player.roomId = from;
    player.resources.boots = 9;
    player.resources.swords = 9;
    g.movePlayer(player.id, to);
    return player;
  }

  it("andar: primeiro o movimento, depois o que a sala fez", () => {
    const g = game();
    walk(g, "room-28", "room-31"); // room-31 é Caverna de Cristal
    expect(g.state.events).toEqual([
      { type: "playerMoved", playerId: "p1", from: "room-28", to: "room-31", by: "tunnel" },
      { type: "roomEffect", playerId: "p1", roomId: "room-31", effect: "crystalCave" },
    ]);
  });

  it("movimento recusado não gera evento nem cobra Boots", () => {
    const g = game();
    const player = g.currentPlayer;
    player.resources.boots = 1;
    expect(() => g.movePlayer(player.id, "room-62")).toThrow();
    expect(player.resources.boots).toBe(1);
    expect(g.state.events).toEqual([]);
  });

  it("pegar Artefato gera o tesouro com o valor", () => {
    const g = game();
    g.state.claimedArtifacts = {};
    g.currentPlayer.roomId = "room-41";
    g.takeArtifact("p1");
    expect(g.state.events).toEqual([
      { type: "treasureObtained", playerId: "p1", roomId: "room-41", treasure: { kind: "artifact", value: 7 } },
    ]);
  });
});

describe("eventos de cartas e Clank!", () => {
  const clankEvents = (g: GameEngine) => g.state.events.filter((e) => e.type === "clankChanged");

  it("jogar carta anuncia a carta e o Clank! que mudou", () => {
    const g = game();
    g.currentPlayer.hand = ["stumble"];
    g.playCard("p1", "stumble");
    expect(g.state.events).toEqual([
      { type: "cardPlayed", playerId: "p1", cardId: "stumble" },
      { type: "clankChanged", playerId: "p1", delta: 1 },
    ]);
  });

  it("não há evento de Clank! quando nada muda (já em zero, ou anulado pelo crédito)", () => {
    const g = game();
    g.currentPlayer.hand = ["move-silently", "stumble"]; // -2 com 0 no saco; depois +1 anulado
    g.playCard("p1", "move-silently");
    g.playCard("p1", "stumble");
    expect(clankEvents(g)).toEqual([]);
  });

  it("comprar da Reserva e vencer o Goblin geram eventos diferentes", () => {
    const g = game();
    g.currentPlayer.resources.skill = 9;
    g.currentPlayer.resources.swords = 9;
    g.acquireFromReserve("p1", "explore");
    g.acquireFromReserve("p1", "goblin");
    expect(g.state.events).toEqual([
      { type: "cardAcquired", playerId: "p1", cardId: "explore", from: "reserve" },
      { type: "monsterDefeated", playerId: "p1", cardId: "goblin", from: "reserve" },
    ]);
  });

  it("compra recusada não cobra nada nem gera evento", () => {
    const g = game();
    g.currentPlayer.resources.skill = 1;
    expect(() => g.acquireFromReserve("p1", "explore")).toThrow(/habilidade insuficiente/i);
    expect(g.currentPlayer.resources.skill).toBe(1);
    expect(g.state.events).toEqual([]);
  });
});

describe("eventos de turno e fim de jogo", () => {
  it("encerrar o turno anuncia de quem é a vez", () => {
    const g = game();
    g.currentPlayer.hand = [];
    g.endTurn("p1");
    expect(g.state.events).toEqual([{ type: "turnChanged", playerId: "p2", turnNumber: 2 }]);
  });

  it("fim de jogo anuncia vencedor e placar uma única vez, sem trocar de turno", () => {
    const g = game();
    const [a, b] = g.state.players;
    b.knockedOut = true;
    g.state.claimedArtifacts = {};
    a.roomId = "room-41";
    g.takeArtifact("p1");
    a.roomId = "entrance";
    g.leaveDungeon("p1");

    const ended = g.state.events.filter((e) => e.type === "gameEnded");
    expect(ended).toEqual([{ type: "gameEnded", winnerId: "p1", scores: g.state.finalScores }]);
    expect(g.state.events.at(-1)?.type).toBe("gameEnded");
    expect(g.state.events.some((e) => e.type === "turnChanged")).toBe(false);
  });
});

