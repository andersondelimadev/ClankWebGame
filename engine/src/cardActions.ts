/**
 * O vocabulário do texto das cartas, em dados. Cada carta declara o que manda fazer; quem
 * executa é `actions.ts`. Um verbo novo é um membro novo de `CardAction` (e o compilador
 * exige a sua execução).
 */
import type { CardEffects } from "./types.js";

export type ChoiceIcon = "skill" | "swords" | "boots" | "gold" | "clank" | "heal" | "drawCards";

/** Uma opção de um efeito "X -OU- Y" (ex: Shrine "USE: $1 -OU- cura 1"). */
export interface ChoiceOption {
  /** Para o cliente desenhar a opção. */
  icon: ChoiceIcon;
  /** Número ao lado do ícone; ausente quando a opção não é uma quantidade. */
  amount?: number;
  /** Texto curto da opção (ex: "Cura 1"). */
  label: string;
  actions: CardAction[];
}

export type CardAction =
  /** Ganha ou perde recursos. */
  | { do: "gain"; effects: CardEffects }
  /** O jogador escolhe uma das opções. */
  | { do: "choose"; options: ChoiceOption[] }
  /** O jogador escolhe uma sala vizinha e vai para ela sem pagar o túnel. */
  | { do: "teleport" }
  /** O jogador descarta uma carta da mão; só então acontece o resto. */
  | { do: "discard"; prompt: string; then: CardAction[] };

export type ActionName = CardAction["do"];

/** Uma ação esperando a vez, e a carta que a pediu. */
export interface QueuedAction {
  cardId: string;
  action: CardAction;
}
