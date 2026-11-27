/** O que cada efeito de carta ou token faz com o jogador. */
import { drawCards, type Rng } from "./deck.js";
import type { CardEffects, PlayerState } from "./types.js";

/**
 * CONFIRMADO no manual oficial: "For each negative Clank! you get, remove one of
 * your Clank! from the Clank! Area. If you don't have enough Clank! there, you can
 * instead avoid adding Clank! later in the turn if an effect would make you do so.
 * Any leftover negative Clank! is lost when your turn ends." Ou seja, Clank!
 * negativo que sobra (jogador já em 0) não é simplesmente descartado — vira um
 * crédito (`pendingClankOffset`) que cancela Clank! positivo de cartas jogadas
 * DEPOIS na mesma mão, e só é perdido no fim do turno.
 */
function applyClank(player: PlayerState, delta: number) {
  if (delta > 0 && player.pendingClankOffset > 0) {
    const offset = Math.min(delta, player.pendingClankOffset);
    delta -= offset;
    player.pendingClankOffset -= offset;
  }
  if (delta > 0) {
    player.clank += delta;
  } else if (delta < 0) {
    const removable = Math.min(player.clank, -delta);
    player.clank -= removable;
    player.pendingClankOffset += -delta - removable;
  }
}

type Applier = (player: PlayerState, amount: number, rng: Rng) => void;

/**
 * Um efeito por chave de `CardEffects`: chave nova no tipo não compila sem a sua função.
 * A ordem das chaves aqui é a ordem de aplicação.
 */
const APPLIERS: Record<keyof CardEffects, Applier> = {
  skill: (player, amount) => void (player.resources.skill += amount),
  swords: (player, amount) => void (player.resources.swords += amount),
  boots: (player, amount) => void (player.resources.boots += amount),
  gold: (player, amount) => void (player.gold += amount),
  clank: applyClank,
  heal: (player, amount) => void (player.damage = Math.max(0, player.damage - amount)),
  drawCards: (player, amount, rng) => {
    const { drawn, drawPile, discardPile } = drawCards(player.drawPile, player.discardPile, amount, rng);
    player.hand.push(...drawn);
    player.drawPile = drawPile;
    player.discardPile = discardPile;
  },
};

/**
 * Aplica os efeitos ao jogador. Devolve quanto o Clank! dele de fato mudou — pode ser 0
 * mesmo havendo efeito de Clank! (já estava em zero, ou um crédito anulou o ganho).
 */
export function applyCardEffects(player: PlayerState, effects: CardEffects, rng: Rng): { clankChange: number } {
  const clankBefore = player.clank;
  for (const key of Object.keys(APPLIERS) as (keyof CardEffects)[]) {
    const amount = effects[key];
    if (amount) APPLIERS[key](player, amount, rng);
  }
  return { clankChange: player.clank - clankBefore };
}
