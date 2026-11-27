/** Trilha de Contagem Regressiva: quem anda nela e o que cada casa provoca. */
import { COUNTDOWN_TRACK_SIZE, type CountdownState } from "./types.js";

export type CountdownEffect =
  | { kind: "attack"; extraCubes: number }
  /** O dragão acorda de vez: quem ainda está na masmorra é nocauteado. */
  | { kind: "collapse" }
  | { kind: "none" };

/**
 * Na primeira vez que QUALQUER jogador sai da masmorra ou é nocauteado, ele (e só ele)
 * passa a andar na trilha. Retorna `false` se a trilha já tinha dono.
 */
export function startCountdown(state: CountdownState, playerId: string): boolean {
  if (state.countdownPlayerId !== null) return false;
  state.countdownPlayerId = playerId;
  state.countdownTrack = 1;
  return true;
}

/**
 * Avança uma casa. Casas 2-4 causam um ataque instantâneo do dragão com cubos extras
 * (+1/+2/+3); a casa 5 nocauteia na hora todo mundo que ainda está na masmorra.
 */
export function advanceCountdown(state: CountdownState): { space: number; effect: CountdownEffect } {
  state.countdownTrack += 1;
  const space = state.countdownTrack;
  if (space >= COUNTDOWN_TRACK_SIZE) return { space, effect: { kind: "collapse" } };
  if (space >= 2) return { space, effect: { kind: "attack", extraCubes: space - 1 } };
  return { space, effect: { kind: "none" } };
}
