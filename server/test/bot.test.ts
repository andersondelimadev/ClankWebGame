/**
 * Caminhos que as partidas só de bots não alcançam: cada teste monta a situação e roda um
 * turno. Servem de rede para reorganizar o bot por dentro.
 */
import { BOARD, GameEngine, type PlayerState } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { runBotTurn, runBotTurns } from "../src/bot.js";
import { BOT_PROFILES } from "../src/botProfiles.js";
import { goalRoom } from "../src/botRoute.js";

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

  it("responde à decisão criada pela última carta, comprada no meio do turno", () => {
    const { engine } = setup({ hand: ["elven-boots"], drawPile: ["invoker-of-the-ancients"] });
    runBotTurn(engine, BOT);
    expectTurnPassed(engine);
  });

  it("responde à decisão criada ao pegar o artefato", () => {
    const { engine, bot } = setup({ roomId: "room-41", hand: ["wand-of-recall"] });
    runBotTurn(engine, BOT);
    expect(bot.artifactsCarried).toBe(1);
    expectTurnPassed(engine);
  });

  it("não joga no lugar de uma pessoa", () => {
    const { engine } = setup();
    const ran = runBotTurns(engine, (id) => id !== BOT && id !== "humano");
    expect(ran).toBe(false);
    expect(engine.currentPlayer.id).toBe(BOT);
  });
});

/** Deixa disponíveis só os artefatos dessas salas. */
function onlyArtifact(engine: GameEngine, ...roomIds: string[]) {
  engine.state.claimedArtifacts = Object.fromEntries(
    Object.values(BOARD.rooms)
      .filter((room) => room.artifactValue !== undefined && !roomIds.includes(room.id))
      .map((room) => [room.id, true]),
  );
}

/** Roda turnos do bot com Boots de sobra, a pessoa só passando a vez, até `done`. */
function playUntil(engine: GameEngine, bot: PlayerState, done: () => boolean) {
  for (let turn = 0; turn < 6 && !done() && engine.state.phase === "playing"; turn++) {
    bot.resources.boots = 30;
    runBotTurn(engine, BOT);
    if (!done() && engine.currentPlayer.id === "humano") {
      engine.playAllCards("humano");
      engine.endTurn("humano");
    }
  }
}

describe("jeitos de jogar", () => {
  it("cauteloso vai ao artefato perto; ousado atravessa mais pelo valioso", () => {
    const { engine, bot } = setup();
    onlyArtifact(engine, "room-41", "room-56");
    expect(goalRoom(engine.state, bot, BOT_PROFILES.cautious)).toBe("room-41");
    expect(goalRoom(engine.state, bot, BOT_PROFILES.bold)).toBe("room-56");
  });

  it("muito ferido, o ousado também procura o mais perto", () => {
    const { engine, bot } = setup({ damage: BOT_PROFILES.bold.retreatDamage });
    onlyArtifact(engine, "room-41", "room-56");
    expect(goalRoom(engine.state, bot, BOT_PROFILES.bold)).toBe("room-41");
  });

  it.each(Object.values(BOT_PROFILES))("$label: sem pressa, leva o artefato para a Entrada", (profile) => {
    const { engine, bot } = setup({ roomId: "room-56", artifactsCarried: 1 });
    expect(goalRoom(engine.state, bot, profile)).toBe(BOARD.entranceRoomId);
  });

  it.each(Object.values(BOT_PROFILES))("$label: sem tempo de chegar lá, ao menos sai das Profundezas", (profile) => {
    const { engine, bot } = setup({ roomId: "room-56", artifactsCarried: 1 });
    Object.assign(engine.state, { countdownPlayerId: "humano", countdownTrack: 4 });
    const goal = goalRoom(engine.state, bot, profile)!;
    expect(goal).not.toBe(BOARD.entranceRoomId);
    expect(BOARD.rooms[goal].isDepths ?? false).toBe(false);
  });

  it("anda antes de lutar: as Swords servem primeiro ao túnel com monstro", () => {
    const from = Object.values(BOARD.rooms).find((r) => r.tunnels.some((t) => t.icon?.monsterSwordCost === 1 && !t.icon.locked))!;
    const to = from.tunnels.find((t) => t.icon?.monsterSwordCost === 1 && !t.icon.locked)!.to;
    const { engine, bot } = setup({ roomId: from.id });
    Object.assign(bot.resources, { swords: 1, boots: 2 });
    onlyArtifact(engine, to);
    engine.state.dungeonRow.slots[0] = "kobold";
    runBotTurn(engine, BOT);
    expect(bot.damage).toBe(0);
  });
});

describe("rota do bot", () => {
  it("atravessa o mapa até o artefato disponível e o pega", () => {
    const { engine, bot } = setup();
    onlyArtifact(engine, "room-43");
    playUntil(engine, bot, () => bot.artifactsCarried > 0);
    expect(bot.artifactsCarried).toBe(1);
    expect(engine.state.claimedArtifacts["room-43"]).toBe(true);
  });

  it("com um artefato, volta até a Entrada e escapa", () => {
    const { engine, bot } = setup({ roomId: "room-43", artifactsCarried: 1 });
    playUntil(engine, bot, () => bot.hasLeftDungeon);
    expect(bot.hasLeftDungeon).toBe(true);
  });

  it("sem chave-mestra, não persegue artefato atrás de cadeado", () => {
    const { engine, bot } = setup({ resources: { skill: 0, swords: 0, boots: 30 } as PlayerState["resources"] });
    onlyArtifact(engine, "room-59");
    runBotTurn(engine, BOT);
    // Não basta terminar na Entrada: indo e voltando ele também terminaria.
    expect(engine.state.events.filter((e) => e.type === "playerMoved")).toEqual([]);
  });

  it("não atravessa um túnel cujo monstro o nocautearia", () => {
    const { engine, bot } = setup({ roomId: "room-61", damage: 9, hasMasterKey: true });
    onlyArtifact(engine, "room-59");
    bot.resources.boots = 5;
    runBotTurn(engine, BOT);
    expect(bot).toMatchObject({ roomId: "room-61", knockedOut: false, damage: 9 });
  });
});
