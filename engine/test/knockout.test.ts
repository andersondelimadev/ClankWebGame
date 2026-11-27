/**
 * Bug real: quem era nocauteado no PRÓPRIO turno continuava sendo o jogador da vez, mas
 * não podia encerrar o turno — a partida travava para todo mundo. Regra do manual: quem é
 * nocauteado não joga mais turnos normais.
 */
import { describe, expect, it } from "vitest";
import { GameEngine } from "../src/game.js";
import { HEALTH_TRACK_SIZE } from "../src/types.js";

/** rng fixo em 0: sempre sai o primeiro cubo do saco. A ("p1") começa, com 1 de vida. */
function almostDead() {
  const game = new GameEngine(
    [
      { id: "p1", name: "A" },
      { id: "p2", name: "B" },
      { id: "p3", name: "C" },
    ],
    () => 0,
  );
  game.state.dungeonRow.slots = [null, null, null, null, null, null];
  for (const p of game.state.players) p.clank = 0;
  const [a] = game.state.players;
  a.damage = HEALTH_TRACK_SIZE - 1;
  return { game, a };
}

/** A atravessa um túnel com monstro sem Swords e é nocauteado. */
function dieInTunnel() {
  const { game, a } = almostDead();
  a.roomId = "room-28";
  a.resources.boots = 1;
  a.resources.swords = 0;
  game.movePlayer("p1", "room-31");
  return { game, a };
}

describe("nocaute no próprio turno", () => {
  it("por túnel com monstro: a vez passa ao próximo jogador", () => {
    const { game, a } = dieInTunnel();
    expect(a.knockedOut).toBe(true);
    expect(game.currentPlayer.id).toBe("p2");
    expect(game.state.log).toContain("A foi nocauteado no próprio turno — a vez passou.");
  });

  it("a partida continua: o próximo joga e encerra o turno normalmente", () => {
    const { game } = dieInTunnel();
    game.playAllCards("p2");
    game.endTurn("p2");
    expect(game.currentPlayer.id).toBe("p3");
  });

  it("as cartas do nocauteado vão para o descarte (continuam valendo pontos) e os recursos zeram", () => {
    const { a } = dieInTunnel();
    expect(a.hand).toEqual([]);
    expect(a.playedThisTurn).toEqual([]);
    expect(a.discardPile).toHaveLength(5);
    expect(a.resources).toEqual({ skill: 0, swords: 0, boots: 0 });
  });

  it("por ataque do dragão ao comprar uma carta: a vez passa e a decisão pendente é descartada", () => {
    const { game, a } = almostDead();
    a.clank = 1;
    a.resources.skill = 4;
    game.state.dungeonRow.slots[0] = "teleporter"; // deixaria um teleporte pendente
    game.state.dungeonRow.drawPile.unshift("diamond"); // a reposição dispara o ataque
    game.acquireCard("p1", 0);

    expect(a.knockedOut).toBe(true);
    expect(game.state.pending).toBeNull();
    expect(game.currentPlayer.id).toBe("p2");
    game.playAllCards("p2"); // não está bloqueado
  });

  it("por ataque do dragão ao vencer um monstro: a vez passa", () => {
    const { game, a } = almostDead();
    a.clank = 1;
    a.resources.swords = 5;
    game.state.dungeonRow.slots[0] = "kobold";
    game.state.dungeonRow.drawPile.unshift("diamond"); // a reposição dispara o ataque
    game.fightMonster("p1", 0);

    expect(a.knockedOut).toBe(true);
    expect(game.currentPlayer.id).toBe("p2");
  });

  it("quem caiu primeiro anda na contagem regressiva quando a vez dele voltaria", () => {
    const { game } = dieInTunnel();
    expect(game.state.countdownTrack).toBe(1);
    for (const id of ["p2", "p3"]) {
      game.playAllCards(id);
      game.endTurn(id);
    }
    expect(game.state.countdownTrack).toBe(2);
    expect(game.currentPlayer.id).toBe("p2");
  });

  it("dano que não nocauteia não passa a vez", () => {
    const { game, a } = almostDead();
    a.damage = 0;
    a.roomId = "room-28";
    a.resources.boots = 1;
    game.movePlayer("p1", "room-31");
    expect(game.currentPlayer.id).toBe("p1");
  });
});
