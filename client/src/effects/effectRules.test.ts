import type { GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { isCentral, planEffects, MAX_BADGES_PER_PLAYER } from "./effectRules";

const labels = (events: GameEvent[], playerId = "a") =>
  planEffects(events)
    .badges.filter((b) => b.playerId === playerId)
    .map((b) => b.label);

describe("o que cada acontecimento anima", () => {
  it("soma o que se repete no mesmo envio, em vez de empilhar selos", () => {
    expect(
      labels([
        { type: "cardPlayed", playerId: "a", cardId: "burgle" },
        { type: "cardPlayed", playerId: "a", cardId: "burgle" },
        { type: "clankChanged", playerId: "a", delta: 2 },
        { type: "clankChanged", playerId: "a", delta: -1 },
      ]),
    ).toEqual(["+1 Clank!", "jogou 2 cartas"]);
  });

  it("não mostra Clank! que subiu e desceu na mesma medida", () => {
    expect(
      labels([
        { type: "clankChanged", playerId: "a", delta: 1 },
        { type: "clankChanged", playerId: "a", delta: -1 },
      ]),
    ).toEqual([]);
  });

  it("entrega cada selo ao jogador certo", () => {
    const events: GameEvent[] = [
      { type: "cardAcquired", playerId: "a", cardId: "mercenary", from: "reserve" },
      { type: "monsterDefeated", playerId: "b", cardId: "kobold", from: "dungeonRow" },
      { type: "itemBought", playerId: "b", item: "backpack" },
    ];
    expect(labels(events, "a")).toEqual(["Mercenário"]);
    expect(labels(events, "b")).toEqual(["comprou Mochila", "venceu Kobold"]);
  });

  it(`mostra no máximo ${MAX_BADGES_PER_PLAYER} selos por jogador, os mais graves primeiro`, () => {
    const shown = labels([
      { type: "cardPlayed", playerId: "a", cardId: "burgle" },
      { type: "cardAcquired", playerId: "a", cardId: "mercenary", from: "reserve" },
      { type: "clankChanged", playerId: "a", delta: 3 },
      { type: "playerDamaged", playerId: "a", amount: 2, source: "tunnel" },
      { type: "playerKnockedOut", playerId: "a" },
    ]);
    expect(shown).toEqual(["nocauteado", "−2 de vida"]);
  });

  it("conta tesouros, sala, fuga e contagem regressiva", () => {
    expect(
      labels([
        { type: "treasureObtained", playerId: "a", roomId: "room-41", treasure: { kind: "artifact", value: 7 } },
        { type: "playerEscaped", playerId: "a" },
      ]),
    ).toEqual(["escapou!", "Artefato 7"]);
    expect(
      labels([
        { type: "roomEffect", playerId: "a", roomId: "room-25", effect: "healingFountain" },
        { type: "countdownAdvanced", playerId: "a", space: 3 },
      ]),
    ).toEqual(["contagem 3/5", "+1 de vida"]);
  });

  it("monta a cena do dragão com todos os cubos sorteados e o dano de cada um", () => {
    const { dragon } = planEffects([
      { type: "dragonAttacked", cubes: ["a", null] },
      { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
      { type: "dragonAttacked", cubes: ["b", "a", null] },
      { type: "playerDamaged", playerId: "b", amount: 1, source: "dragon" },
      { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
      { type: "playerDamaged", playerId: "a", amount: 4, source: "tunnel" },
    ]);
    expect(dragon).toEqual({ attacks: 2, cubes: ["a", null, "b", "a", null], damage: { a: 2, b: 1 } });
  });

  it("sem ataque, não há cena do dragão", () => {
    expect(planEffects([{ type: "playerDamaged", playerId: "a", amount: 1, source: "tunnel" }]).dragon).toBeNull();
  });

  it("informa quanto cada um se feriu, de qualquer origem", () => {
    const { hurt } = planEffects([
      { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
      { type: "playerDamaged", playerId: "a", amount: 2, source: "tunnel" },
    ]);
    expect(hurt).toEqual({ a: 3 });
  });

  it("no centro da tela, só o que é meu ou mexe com a mesa toda", () => {
    const central = (event: GameEvent) => isCentral(event, "a");
    expect(central({ type: "treasureObtained", playerId: "a", roomId: "r", treasure: { kind: "monkeyIdol", name: "x" } })).toBe(true);
    expect(central({ type: "treasureObtained", playerId: "b", roomId: "r", treasure: { kind: "monkeyIdol", name: "x" } })).toBe(false);
    expect(central({ type: "playerKnockedOut", playerId: "b" })).toBe(true);
    expect(central({ type: "playerEscaped", playerId: "b" })).toBe(true);
    expect(central({ type: "countdownAdvanced", playerId: "b", space: 5 })).toBe(true);
    expect(central({ type: "playerDamaged", playerId: "b", amount: 1, source: "tunnel" })).toBe(false);
  });
});
