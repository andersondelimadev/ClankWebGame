/**
 * O navegador pode mandar qualquer coisa. Para toda mensagem que leva um argumento, um valor
 * sem sentido precisa ser recusado com uma mensagem do jogo e sem mudar nada.
 */
import { GameEngine, type PendingAction } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { GAME_ACTIONS } from "../src/gameActions.js";

const JUNK: unknown[] = [undefined, null, -1, 1.5, 999, "", "0", "banana", "length", "constructor", "toString", "__proto__", {}, []];

const CHOICE: PendingAction = {
  type: "choice",
  cardId: "apothecary",
  cardName: "Boticário",
  options: [{ icon: "gold", amount: 2, label: "Moedas +2", actions: [{ do: "gain", effects: { gold: 2 } }] }],
};

/** Mensagens com argumento e a decisão pendente que cada uma precisa para ser avaliada. */
const WITH_ARGUMENT: Record<string, PendingAction | null> = {
  play_card: null,
  acquire_card: null,
  fight_monster: null,
  acquire_from_reserve: null,
  move_player: null,
  buy_market_item: null,
  teleport_to: { type: "teleport", cardId: "teleporter", cardName: "Teleportador" },
  resolve_choice: CHOICE,
  resolve_pick: { type: "pick", cardId: "treasure-hunter", cardName: "Caçador de Tesouros", prompt: "Escolha", targets: [{ kind: "rowSlot", slot: 0, cardId: "ladder" }] },
  resolve_discard_choice: { type: "discard", cardId: "sleight-of-hand", cardName: "Prestidigitação", prompt: "Descarte", then: [] },
};

/** Alguém com dinheiro e recursos de sobra, num Mercado: nada é recusado por falta deles. */
function richPlayer(pending: PendingAction | null) {
  const engine = new GameEngine([{ id: "a", name: "Ana" }], () => 0.5);
  const player = engine.state.players[0];
  Object.assign(player, { roomId: "room-42", gold: 100, resources: { skill: 50, swords: 50, boots: 50 } });
  engine.state.pending = pending && { ...pending };
  return engine;
}

const snapshot = (engine: GameEngine) => JSON.stringify({ ...engine.state, log: [], events: [] });

describe("mensagens com argumento sem sentido", () => {
  it("a sala escolhida para o teste é mesmo um Mercado", () => {
    const engine = richPlayer(null);
    expect(() => GAME_ACTIONS.buy_market_item(engine, "a", "key")).not.toThrow();
  });

  it.each(Object.entries(WITH_ARGUMENT))("%s recusa e não muda nada", (message, pending) => {
    for (const junk of JUNK) {
      const engine = richPlayer(pending);
      const before = snapshot(engine);
      let refusal: unknown;
      try {
        GAME_ACTIONS[message](engine, "a", junk);
      } catch (error) {
        refusal = error;
      }
      const sent = `${message}(${JSON.stringify(junk)})`;
      expect(refusal, `${sent} foi aceito`).toBeInstanceOf(Error);
      // Um TypeError é o motor quebrando, não recusando.
      expect(refusal, `${sent} quebrou: ${refusal}`).not.toBeInstanceOf(TypeError);
      expect(snapshot(engine), `${sent} mudou o jogo`).toBe(before);
    }
  });
});
