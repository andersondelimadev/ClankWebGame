/**
 * Manual, "knocked out": quem pegou um Artefato E saiu das Profundezas é resgatado e conta
 * os pontos; quem não tem Artefato, ou ainda está nas Profundezas, perde a disputa.
 */
import { describe, expect, it } from "vitest";
import { BOARD } from "../src/board.js";
import { GameEngine } from "../src/game.js";
import { finishIfOver } from "../src/gameEnd.js";
import { createJournal } from "../src/journal.js";
import { computeFinalScores, outcomeOf, pickWinner } from "../src/scoring.js";
import type { PlayerState } from "../src/types.js";

const DEPTHS = Object.values(BOARD.rooms).find((r) => r.isDepths)!.id;
const ABOVE = Object.values(BOARD.rooms).find((r) => !r.isDepths && !r.isEntrance)!.id;

function players(...overrides: Partial<PlayerState>[]) {
  const game = new GameEngine(
    overrides.map((_, i) => ({ id: `p${i + 1}`, name: `J${i + 1}` })),
    () => 0.5,
  );
  game.state.players.forEach((player, i) => Object.assign(player, overrides[i]));
  return game;
}

const fallen = (roomId: string, artifactsCarried: number, gold = 0): Partial<PlayerState> => ({
  knockedOut: true,
  roomId,
  artifactsCarried,
  points: artifactsCarried * 10,
  gold,
});
const escaped = (gold = 0): Partial<PlayerState> => ({ hasLeftDungeon: true, artifactsCarried: 1, points: 5, gold });

describe("desfecho de cada jogador", () => {
  it.each([
    ["escapou", escaped(), "escaped"],
    ["caiu fora das Profundezas com Artefato", fallen(ABOVE, 1), "rescued"],
    ["caiu nas Profundezas com Artefato", fallen(DEPTHS, 1), "eliminated"],
    ["caiu fora das Profundezas sem Artefato", fallen(ABOVE, 0), "eliminated"],
  ])("%s", (_case, overrides, outcome) => {
    expect(outcomeOf(players(overrides).state.players[0])).toBe(outcome);
  });

  it("coroa sem Artefato não resgata ninguém", () => {
    const game = players({ ...fallen(ABOVE, 0), crowns: 1, points: 10 });
    expect(computeFinalScores(game.state.players).p1).toBe(0);
  });
});

describe("vencedor", () => {
  it("quem foi eliminado não vence, mesmo com mais pontos", () => {
    const game = players(fallen(DEPTHS, 2, 90), escaped());
    const scores = computeFinalScores(game.state.players);
    expect(scores.p1).toBe(0);
    expect(pickWinner(game.state.players, scores)?.id).toBe("p2");
  });

  it("se todos foram eliminados, ninguém vence", () => {
    const game = players(fallen(DEPTHS, 1), fallen(ABOVE, 0));
    expect(pickWinner(game.state.players, computeFinalScores(game.state.players))).toBeUndefined();
    finishIfOver(game.state, createJournal(game.state));
    expect(game.state.log.at(-1)).toBe("A partida terminou: ninguém escapou do dragão.");
    expect(game.state.events.at(-1)).toMatchObject({ type: "gameEnded", winnerId: null });
  });
});
