import { describe, expect, it } from "vitest";
import { describeDragonAttack, summarizeAttack } from "../src/dragonReport.js";
import type { GameEvent } from "../src/events.js";
import { GameEngine } from "../src/game.js";

const names: Record<string, string> = { a: "Ana", b: "Bia" };
const tell = (events: GameEvent[]) => describeDragonAttack(summarizeAttack(events)!, (id) => names[id]);
const hit = (playerId: string): GameEvent => ({ type: "playerDamaged", playerId, amount: 1, source: "dragon" });

describe("resumo de um ataque do dragão", () => {
  it("cita cada ferido uma vez, com a quantidade, na ordem do sorteio", () => {
    const events: GameEvent[] = [
      { type: "dragonAttacked", cubes: ["b", null, "a", "b", "b"] },
      hit("b"),
      hit("a"),
      hit("b"),
      hit("b"),
    ];
    expect(tell(events)).toBe("O dragão atacou! 5 cubos sorteados (1 do dragão). Sofreram dano: Bia 3, Ana 1.");
  });

  it("diz quem foi nocauteado", () => {
    const events: GameEvent[] = [{ type: "dragonAttacked", cubes: ["a"] }, hit("a"), { type: "playerKnockedOut", playerId: "a" }];
    expect(tell(events)).toBe("O dragão atacou! 1 cubo sorteado. Sofreram dano: Ana 1 (nocaute).");
  });

  it("quando ninguém se fere, diz isso", () => {
    expect(tell([{ type: "dragonAttacked", cubes: [null, null] }])).toBe(
      "O dragão atacou! 2 cubos sorteados (2 do dragão). Ninguém sofreu dano.",
    );
  });

  it("não mistura o ataque seguinte nem o dano de túnel", () => {
    const events: GameEvent[] = [
      { type: "dragonAttacked", cubes: [null] },
      { type: "playerDamaged", playerId: "a", amount: 2, source: "tunnel" },
      { type: "dragonAttacked", cubes: ["b"] },
      hit("b"),
    ];
    expect(summarizeAttack(events)!.victims).toEqual([]);
  });

  it("só resume a partir de um ataque", () => {
    expect(summarizeAttack([hit("a")])).toBeNull();
  });

  it("o registro da partida usa o mesmo texto", () => {
    const game = new GameEngine(
      [
        { id: "a", name: "Ana" },
        { id: "b", name: "Bia" },
      ],
      () => 0,
    );
    (game as unknown as { dangers: { dragonAttack: () => void } }).dangers.dragonAttack();
    expect(game.state.log.at(-1)).toBe("O dragão atacou! 3 cubos sorteados. Sofreram dano: Ana 3.");
  });
});
