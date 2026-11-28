/** Regras sobre quem assiste: o que pode ver e quando o ritmo dos bots pode mudar. */
import type { GameEngine } from "@clank/engine";
import type { ClankRoomState } from "./schema.js";

function seatedPeople(state: ClankRoomState): number {
  return [...state.players.values()].filter((player) => !player.isBot).length;
}

/** Com duas pessoas à mesa, uma não pode parar nem acelerar os bots da outra. */
export function canAdjustPace(state: ClankRoomState): boolean {
  return seatedPeople(state) <= 1;
}

/**
 * Cada jogador vê a própria mão. Quem só assiste vê a do bot da vez, e apenas quando não
 * há pessoa à mesa: assim ninguém usa um segundo navegador para espiar um adversário.
 */
export function handFor(engine: GameEngine, state: ClankRoomState, viewerId: string): string[] | null {
  const own = engine.state.players.find((player) => player.id === viewerId);
  if (own) return own.hand;
  const { id, hand } = engine.currentPlayer;
  return seatedPeople(state) === 0 && state.players.get(id)?.isBot ? hand : null;
}
