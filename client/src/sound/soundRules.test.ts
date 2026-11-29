import type { GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { soundsFor, type Listener } from "./soundRules";

const ME: Listener = { myId: "a", playing: true, fastBots: false };
const names = (events: GameEvent[], listener = ME) => soundsFor(events, listener).map((cue) => cue.sound);

describe("o que se ouve", () => {
  it("toca o dragão e o meu dano antes de qualquer coisa miúda", () => {
    expect(
      names([
        { type: "cardPlayed", playerId: "a", cardId: "burgle" },
        { type: "dragonAttacked", cubes: ["a"] },
        { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
      ]),
    ).toEqual(["roar", "hurt"]);
  });

  it("não repete o mesmo som em um envio", () => {
    const card: GameEvent = { type: "cardPlayed", playerId: "a", cardId: "burgle" };
    expect(names([card, card, card])).toEqual(["card"]);
  });

  it("das jogadas dos outros, só o que é importante, e mais baixo", () => {
    expect(names([{ type: "cardPlayed", playerId: "b", cardId: "burgle" }])).toEqual([]);
    const [cue] = soundsFor([{ type: "playerKnockedOut", playerId: "b" }], ME);
    expect(cue.sound).toBe("knockout");
    expect(cue.volume).toBeLessThan(1);
  });

  it("só chama a atenção quando a vez é minha", () => {
    expect(names([{ type: "turnChanged", playerId: "a", turnNumber: 2 }])).toEqual(["turn"]);
    expect(names([{ type: "turnChanged", playerId: "b", turnNumber: 2 }])).toEqual([]);
  });

  it("com os bots rápidos, corta os sons miúdos", () => {
    const move: GameEvent = { type: "playerMoved", playerId: "a", from: "entrance", to: "room-25", by: "tunnel" };
    expect(names([move])).toEqual(["step"]);
    expect(names([move], { ...ME, fastBots: true })).toEqual([]);
  });

  it("perder, vencer e assistir soam diferente", () => {
    const end = (winnerId: string | null): GameEvent => ({ type: "gameEnded", winnerId, scores: {} });
    expect(names([end("a")])).toEqual(["victory"]);
    expect(names([end("b")])).toEqual(["defeat"]);
    expect(names([end(null)])).toEqual(["defeat"]);
    expect(names([end("b")], { ...ME, playing: false })).toEqual(["victory"]);
  });

  it("cubo de Clank! que sai não faz barulho", () => {
    expect(names([{ type: "clankChanged", playerId: "a", delta: -2 }])).toEqual([]);
  });
});
