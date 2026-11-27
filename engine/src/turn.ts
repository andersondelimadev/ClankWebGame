/** Rotação de turnos: o que se limpa ao terminar e quem joga depois. */
import { drawCards, type Rng } from "./deck.js";
import { HAND_SIZE } from "./player.js";
import type { GameState } from "./state.js";
import { emptyResources, type PlayerState } from "./types.js";

/** Fim da área de jogo do turno: cartas para o descarte, recursos e travas zerados. */
export function clearTurnArea(player: PlayerState) {
  player.discardPile.push(...player.hand, ...player.playedThisTurn);
  player.hand = [];
  player.playedThisTurn = [];
  player.resources = emptyResources();
  player.bootsExhausted = false;
  player.pendingClankOffset = 0;
}

/**
 * Compra a mão do próximo turno. Muta o mesmo objeto (em vez de substituí-lo) pra
 * qualquer referência externa ao jogador continuar válida.
 */
export function drawNewHand(player: PlayerState, rng: Rng) {
  const { drawn, drawPile, discardPile } = drawCards(player.drawPile, player.discardPile, HAND_SIZE, rng);
  player.hand = drawn;
  player.drawPile = drawPile;
  player.discardPile = discardPile;
}

/**
 * Índice de quem joga depois. Quando a vez passa por quem anda na Contagem Regressiva, o
 * "turno" dele é um passo na trilha (`takeCountdownTurn`) e a vez segue adiante. Devolve
 * `null` se a partida acabou no caminho.
 */
export function findNextPlayerIndex(
  state: GameState,
  takeCountdownTurn: (player: PlayerState) => void,
): number | null {
  const total = state.players.length;
  let next = state.currentPlayerIndex;
  for (let i = 0; i < total; i++) {
    next = (next + 1) % total;
    const candidate = state.players[next];
    if (candidate.id === state.countdownPlayerId) {
      takeCountdownTurn(candidate);
      if (state.phase === "ended") return null;
      continue;
    }
    if (!candidate.knockedOut && !candidate.hasLeftDungeon) break;
  }
  return next;
}
