import { GameEngine } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { Lobby } from "../src/lobby.js";
import { MAX_LOG_LINES } from "../src/roomLog.js";
import { ClankRoomState } from "../src/schema.js";
import { createStateMirror } from "../src/stateMirror.js";

function setup() {
  const target = new ClankRoomState();
  const lobby = new Lobby(target);
  lobby.join("a");
  lobby.join("b");
  const engine = new GameEngine(
    [
      { id: "a", name: "Ana" },
      { id: "b", name: "Bia" },
    ],
    () => 0.5,
  );
  return { engine, target, mirror: createStateMirror(engine, target) };
}

describe("espelho do estado", () => {
  it("copia o que é público e deixa a mão de fora", () => {
    const { engine, target, mirror } = setup();
    engine.state.players[0].gold = 7;
    mirror.sync();
    expect(target.currentPlayerId).toBe("a");
    expect(target.players.get("a")).toMatchObject({ gold: 7, handCount: 5, finalScore: -1 });
    expect([...target.dungeonRowSlots]).toEqual(engine.state.dungeonRow.slots);
    expect(JSON.stringify(target.toJSON())).not.toContain('"hand":');
  });

  it("repassa cada linha do log uma única vez", () => {
    const { engine, target, mirror } = setup();
    engine.state.log.push("primeira");
    mirror.sync();
    mirror.sync();
    expect([...target.log].filter((line) => line === "primeira")).toHaveLength(1);
  });

  it("continua repassando o log depois que a tela já descartou linhas antigas", () => {
    const { engine, target, mirror } = setup();
    for (let i = 0; i < MAX_LOG_LINES * 2; i++) engine.state.log.push(`linha ${i}`);
    mirror.sync();
    engine.state.log.push("a mais nova");
    mirror.sync();
    expect(target.log).toHaveLength(MAX_LOG_LINES);
    expect(target.log[MAX_LOG_LINES - 1]).toBe("a mais nova");
  });

  it("publica a decisão pendente em um campo só, com o tipo dentro", () => {
    const { engine, target, mirror } = setup();
    const pending = { type: "teleport" as const, cardId: "teleporter", cardName: "Teleportador" };
    engine.state.pending = pending;
    mirror.sync();
    expect(JSON.parse(target.pendingJson)).toEqual(pending);
    engine.state.pending = null;
    mirror.sync();
    expect(target.pendingJson).toBe("");
  });

  it("devolve cada evento uma única vez, na ordem em que aconteceu", () => {
    const { engine, mirror } = setup();
    mirror.sync();
    engine.playAllCards("a");
    const first = mirror.sync();
    expect(first.filter((e) => e.type === "cardPlayed")).toHaveLength(5);
    expect(mirror.sync()).toEqual([]);
    engine.endTurn("a");
    expect(mirror.sync().at(-1)).toMatchObject({ type: "turnChanged", playerId: "b" });
  });

  it("marca o fim da partida", () => {
    const { engine, target, mirror } = setup();
    engine.state.phase = "ended";
    engine.state.finalScores = { a: 12, b: 3 };
    mirror.sync();
    expect(target.phase).toBe("ended");
    expect(target.players.get("a")!.finalScore).toBe(12);
  });

  it("entrega a contagem de pontos de cada jogador só no fim, e ela soma a pontuação", () => {
    const { engine, target, mirror } = setup();
    mirror.sync();
    expect(target.players.get("a")!.scoreJson).toBe("");
    Object.assign(engine.state.players[0], { hasLeftDungeon: true, artifactsCarried: 1, artifactPoints: 7, points: 7, gold: 3 });
    engine.state.phase = "ended";
    engine.state.finalScores = { a: 0, b: 0 };
    mirror.sync();
    const lines = JSON.parse(target.players.get("a")!.scoreJson) as { kind: string; points: number }[];
    expect(lines.map((l) => l.kind)).toEqual(expect.arrayContaining(["artifact", "gold", "mastery"]));
    expect(lines.reduce((sum, l) => sum + l.points, 0)).toBe(7 + 3 + 20);
  });
});
