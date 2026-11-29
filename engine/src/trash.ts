/**
 * "Trash" — CONFIRMADO no manual: "When you trash a card, you choose one from your discard
 * pile (or your play area) and return it to the box at the end of the turn." Do descarte ela
 * sai na hora (não faz diferença no jogo); da área de jogo, só quando o turno acaba.
 */
import type { PickTarget } from "./cardActions.js";
import type { PlayerState } from "./types.js";

type OwnCard = Extract<PickTarget, { kind: "ownCard" }>;

/** Uma opção por carta diferente em cada lugar; as já marcadas para sair não contam. */
export function trashTargets(player: PlayerState, marked: string[]): OwnCard[] {
  const inPlay = [...player.playedThisTurn];
  for (const cardId of marked) {
    const index = inPlay.indexOf(cardId);
    if (index !== -1) inPlay.splice(index, 1);
  }
  const of = (zone: OwnCard["zone"], cards: string[]) =>
    [...new Set(cards)].map((cardId): OwnCard => ({ kind: "ownCard", zone, cardId }));
  return [...of("playedThisTurn", inPlay), ...of("discardPile", player.discardPile)];
}

export function trashChosen(marked: string[], player: PlayerState, { zone, cardId }: OwnCard) {
  if (zone === "playedThisTurn") marked.push(cardId);
  else player.discardPile.splice(player.discardPile.indexOf(cardId), 1);
}

/** No fim do turno: tira uma cópia de cada carta marcada, da área de jogo ou do descarte. */
export function removeMarked(player: PlayerState, marked: string[]) {
  for (const cardId of marked) {
    const pile = player.playedThisTurn.includes(cardId) ? player.playedThisTurn : player.discardPile;
    const index = pile.indexOf(cardId);
    if (index !== -1) pile.splice(index, 1);
  }
}
