/**
 * Caminhos que as partidas só de bots não alcançam: cada teste monta a situação e roda um
 * turno. Servem de rede para reorganizar o bot por dentro.
 */
import { GameEngine, type PlayerState } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { runBotTurn, runBotTurns } from "../src/bot.js";

const BOT = "bot-1";

function setup(overrides: Partial<PlayerState> = {}) {
  const engine = new GameEngine(
    [
      { id: BOT, name: "Bot 1" },
      { id: "humano", name: "Pessoa" },
    ],
    () => 0.5,
  );
  // Com 2 jogadores o manual retira 2 artefatos sorteados; aqui todos ficam disponíveis.
  engine.state.claimedArtifacts = {};
  const bot = engine.state.players[0];
  Object.assign(bot, { hand: [], ...overrides });
  return { engine, bot };
}

function expectTurnPassed(engine: GameEngine) {
  expect(engine.state.pending).toBeNull();
  expect(engine.currentPlayer.id).toBe("humano");
}

describe("bot", () => {
  it("pega o artefato da sala onde está", () => {
    const { engine, bot } = setup({ roomId: "room-41" });
    runBotTurn(engine, BOT);
    expect(bot.artifactsCarried).toBe(1);
    expectTurnPassed(engine);
  });

  it("sai da masmorra quando está na Entrada com um artefato", () => {
    const { engine, bot } = setup({ roomId: "entrance", artifactsCarried: 1 });
    runBotTurn(engine, BOT);
    expect(bot.hasLeftDungeon).toBe(true);
    expect(engine.currentPlayer.id).toBe("humano");
  });

  it.each(["apothecary", "sleight-of-hand", "teleporter"])(
    "resolve a decisão pendente de %s e termina o turno",
    (cardId) => {
      const { engine, bot } = setup({ hand: [cardId, "burgle"] });
      runBotTurn(engine, BOT);
      expectTurnPassed(engine);
      expect(bot.playedThisTurn).toEqual([]);
    },
  );

  it("não joga no lugar de uma pessoa", () => {
    const { engine } = setup();
    const ran = runBotTurns(engine, (id) => id !== BOT && id !== "humano");
    expect(ran).toBe(false);
    expect(engine.currentPlayer.id).toBe(BOT);
  });
});
