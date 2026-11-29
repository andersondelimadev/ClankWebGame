import { BOARD, getCard, type GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { narrate as tell } from "./narration";

const narrate = (events: GameEvent[]) => tell(events, (id) => ({ a: "Ana", b: "Bia" })[id] ?? "?");

const burgle = getCard("burgle").nomePt;
const next = BOARD.rooms[BOARD.entranceRoomId].tunnels[0].to;
const room = BOARD.rooms[next].name;

describe("a frase de cada jogada", () => {
  it("diz qual carta foi jogada, e entrega a carta para mostrar", () => {
    expect(narrate([{ type: "cardPlayed", playerId: "a", cardId: "burgle" }])).toEqual({
      playerId: "a",
      text: `jogou ${burgle}`,
      cardId: "burgle",
    });
  });

  it("distingue comprar de vencer, e a Reserva da Masmorra", () => {
    expect(narrate([{ type: "cardAcquired", playerId: "a", cardId: "mercenary", from: "reserve" }])!.text).toBe(
      `comprou ${getCard("mercenary").nomePt} na Reserva`,
    );
    expect(narrate([{ type: "monsterDefeated", playerId: "a", cardId: "kobold", from: "dungeonRow" }])!.text).toBe(
      `venceu ${getCard("kobold").nomePt}`,
    );
  });

  it("junta o que veio na mesma jogada, na ordem em que aconteceu", () => {
    const events: GameEvent[] = [
      { type: "playerMoved", playerId: "a", from: "entrance", to: next, by: "tunnel" },
      { type: "playerDamaged", playerId: "a", amount: 2, source: "tunnel" },
    ];
    expect(narrate(events)!.text).toBe(`andou até ${room} · levou 2 de dano`);
  });

  it("não atribui a quem jogou o que aconteceu com os outros", () => {
    const events: GameEvent[] = [
      { type: "cardAcquired", playerId: "a", cardId: "mercenary", from: "reserve" },
      { type: "dragonAttacked", cubes: ["b"] },
      { type: "playerDamaged", playerId: "b", amount: 1, source: "dragon" },
    ];
    expect(narrate(events)!.text).toBe(
      `comprou ${getCard("mercenary").nomePt} na Reserva · O dragão atacou! 1 cubo sorteado. Sofreram dano: Bia 1.`,
    );
  });

  it("não põe o nome de um bot na frente do ataque que veio antes da vez dele", () => {
    const events: GameEvent[] = [
      { type: "dragonAttacked", cubes: [null] },
      { type: "turnChanged", playerId: "b", turnNumber: 3 },
    ];
    expect(narrate(events)).toEqual({ text: "O dragão atacou! 1 cubo sorteado (1 do dragão). Ninguém sofreu dano." });
  });

  it("na troca de vez, fala de quem começa", () => {
    expect(narrate([{ type: "turnChanged", playerId: "b", turnNumber: 3 }])).toEqual({
      playerId: "b",
      text: "começou o turno",
      cardId: undefined,
    });
  });

  it("não tem o que dizer quando nada de um jogador aconteceu", () => {
    expect(narrate([])).toBeNull();
    expect(narrate([{ type: "clankChanged", playerId: "a", delta: 0 }])).toBeNull();
  });
});
