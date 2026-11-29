import type { GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { noticesFor } from "./noticeRules";

const NAMES: Record<string, string> = { a: "Ana", b: "Bia" };
const name = (id: string) => NAMES[id] ?? "?";
const texts = (events: GameEvent[]) => noticesFor(events, name).map((n) => n.text);

describe("avisos a partir dos eventos", () => {
  it("não avisa sobre o que já tem retorno na tela", () => {
    expect(
      texts([
        { type: "cardPlayed", playerId: "a", cardId: "burgle" },
        { type: "clankChanged", playerId: "a", delta: 1 },
        { type: "playerMoved", playerId: "a", from: "entrance", to: "room-25", by: "tunnel" },
        { type: "roomEffect", playerId: "a", roomId: "room-25", effect: "crystalCave" },
        { type: "turnChanged", playerId: "b", turnNumber: 2 },
      ]),
    ).toEqual([]);
  });

  it("conta no ataque do dragão quem levou dano e quantos cubos eram pretos", () => {
    const attack: GameEvent[] = [
      { type: "dragonAttacked", cubes: ["a", null, "a", "b"] },
      { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
      { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
      { type: "playerDamaged", playerId: "b", amount: 1, source: "dragon" },
    ];
    expect(texts(attack)).toEqual([
      "O dragão atacou! 4 cubos sorteados (1 do dragão). Sofreram dano: Ana 2, Bia 1.",
    ]);
  });

  it("não mistura o dano de dois ataques seguidos", () => {
    expect(
      texts([
        { type: "dragonAttacked", cubes: [null] },
        { type: "dragonAttacked", cubes: ["b"] },
        { type: "playerDamaged", playerId: "b", amount: 1, source: "dragon" },
      ]),
    ).toEqual([
      "O dragão atacou! 1 cubo sorteado (1 do dragão). Ninguém sofreu dano.",
      "O dragão atacou! 1 cubo sorteado. Sofreram dano: Bia 1.",
    ]);
  });

  it("avisa dano de túnel e nocaute, cada um uma vez", () => {
    expect(
      texts([
        { type: "playerDamaged", playerId: "b", amount: 2, source: "tunnel" },
        { type: "playerKnockedOut", playerId: "b" },
      ]),
    ).toEqual(["Bia levou 2 de dano passando por um túnel com monstro.", "Bia foi nocauteado!"]);
  });

  it("só fala da Contagem Regressiva quando o dragão acorda de vez", () => {
    expect(texts([{ type: "countdownAdvanced", playerId: "a", space: 2 }])).toEqual([]);
    expect(texts([{ type: "countdownAdvanced", playerId: "a", space: 5 }])[0]).toMatch(/acordou de vez/);
  });

  it("não repete o nocaute que o resumo do ataque já conta", () => {
    expect(
      texts([
        { type: "dragonAttacked", cubes: ["a", "b"] },
        { type: "playerDamaged", playerId: "a", amount: 1, source: "dragon" },
        { type: "playerKnockedOut", playerId: "a" },
        { type: "playerDamaged", playerId: "b", amount: 1, source: "dragon" },
        { type: "playerKnockedOut", playerId: "b" },
      ]),
    ).toEqual(["O dragão atacou! 2 cubos sorteados. Sofreram dano: Ana 1 (nocaute), Bia 1 (nocaute)."]);
  });

  it("descreve tesouros, com o efeito do segredo", () => {
    const [secret, idol, artifact] = texts([
      { type: "treasureObtained", playerId: "a", roomId: "room-25", treasure: { kind: "secret", name: "Cálice", major: true } },
      { type: "treasureObtained", playerId: "a", roomId: "room-25", treasure: { kind: "monkeyIdol", name: "Macaco Surdo" } },
      { type: "treasureObtained", playerId: "a", roomId: "room-41", treasure: { kind: "artifact", value: 7 } },
    ]);
    expect(secret).toMatch(/^Ana encontrou um Segredo Maior \(Cálice\)/);
    expect(idol).toBe('Ana pegou o Ídolo de Macaco "Macaco Surdo" (5 pontos)!');
    expect(artifact).toBe("Ana pegou um artefato (7 pontos) em Câmara da Cruz! O dragão está mais irritado.");
  });

  it("avisa cura, fuga e fim de partida", () => {
    expect(
      texts([
        { type: "roomEffect", playerId: "a", roomId: "room-25", effect: "healingFountain" },
        { type: "playerEscaped", playerId: "a" },
        { type: "gameEnded", winnerId: "a", scores: { a: 30, b: 0 } },
      ]),
    ).toEqual([
      "Ana entrou numa Fonte de Cura: -1 dano.",
      "Ana escapou da masmorra!",
      "A partida terminou! Ana venceu com 30 pontos.",
    ]);
  });
});
