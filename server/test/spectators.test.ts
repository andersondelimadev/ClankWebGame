/** Quem assiste: o que pode ver e se pode mexer no ritmo dos bots. */
import { GameEngine } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { Lobby } from "../src/lobby.js";
import { ClankRoomState } from "../src/schema.js";
import { canAdjustPace, handFor } from "../src/spectators.js";

/** Uma mesa com as pessoas dadas e dois bots, já em jogo. */
function table(...people: string[]) {
  const state = new ClankRoomState();
  const lobby = new Lobby(state);
  for (const id of people) lobby.join(id);
  lobby.addBot();
  lobby.addBot();
  const engine = new GameEngine(
    lobby.connectedPlayers().map(({ id, name }) => ({ id, name })),
    () => 0.5,
  );
  return { state, lobby, engine };
}

describe("ritmo dos bots", () => {
  it("pode ser mudado quando ninguém está sentado", () => {
    expect(canAdjustPace(table().state)).toBe(true);
  });

  it("pode ser mudado por quem joga sozinho contra bots", () => {
    expect(canAdjustPace(table("ana").state)).toBe(true);
  });

  it("não pode ser mudado com duas pessoas à mesa: afetaria a outra", () => {
    expect(canAdjustPace(table("ana", "bia").state)).toBe(false);
  });
});

describe("a mão que cada um vê", () => {
  it("quem joga vê a própria", () => {
    const { engine, state } = table("ana");
    expect(handFor(engine, state, "ana")).toBe(engine.state.players[0].hand);
  });

  it("quem assiste a uma mesa de bots vê a do bot da vez", () => {
    const { engine, state } = table();
    expect(handFor(engine, state, "curioso")).toBe(engine.currentPlayer.hand);
  });

  it("quem assiste a uma mesa com uma pessoa não vê mão nenhuma", () => {
    const { engine, state } = table("ana");
    engine.state.currentPlayerIndex = 1;
    expect(handFor(engine, state, "curioso")).toBeNull();
  });

  it("a mão de quem saiu da mesa não é mostrada a ninguém", () => {
    const { engine, state } = table("ana");
    state.players.delete("ana");
    expect(handFor(engine, state, "curioso")).toBeNull();
  });
});
