/**
 * Teste de caracterização do bot: não diz se ele joga BEM, diz se passou a jogar DIFERENTE.
 * Partidas inteiras só de bots, com a sorte fixada por semente.
 */
import { GameEngine, type GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { runBotTurns } from "../src/bot.js";

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const MAX_ROUNDS = 10;

/** Gerador pseudoaleatório com semente (mulberry32). */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}

function playBotGame(seed: number) {
  const count = 2 + (seed % 3);
  const game = new GameEngine(
    Array.from({ length: count }, (_, i) => ({ id: `bot-${i + 1}`, name: `Bot ${i + 1}` })),
    seeded(seed),
  );
  // Cada chamada roda no máximo 20 turnos (a proteção do próprio `runBotTurns`).
  for (let round = 0; round < MAX_ROUNDS && game.state.phase === "playing"; round++) {
    // Os dois jeitos na mesma mesa, como no nível misto.
    runBotTurns(game, () => true, (id) => (Number(id.slice(4)) % 2 === 1 ? "cautious" : "bold"));
  }
  return game;
}

describe("comportamento do bot", () => {
  const games = SEEDS.map(playBotGame);

  it("joga sempre do mesmo jeito diante da mesma sorte", () => {
    const portraits = games.map((game, i) => {
      const { state } = game;
      const players = state.players.map((p) => `${p.roomId}:${p.damage}:${p.gold}:${p.points}`);
      return `${SEEDS[i]} turno=${state.turnNumber} ${state.phase} ${players.join(" ")} log=${hash(state.log.join("\n"))}`;
    });
    expect(portraits).toMatchSnapshot();
  });

  it("exercita as ações que um jogador faz", () => {
    const seen = new Set<GameEvent["type"]>(games.flatMap((g) => g.state.events.map((e) => e.type)));
    expect([...seen].sort()).toMatchSnapshot();
    const expected = ["cardPlayed", "cardAcquired", "monsterDefeated", "playerMoved", "treasureObtained", "playerEscaped", "gameEnded"] as const;
    for (const type of expected) {
      expect(seen).toContain(type);
    }
  });

  it("leva as partidas até o fim", () => {
    const unfinished = SEEDS.filter((_, i) => games[i].state.phase !== "ended");
    expect(unfinished).toEqual([]);
  });
});
