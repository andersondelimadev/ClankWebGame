/**
 * Como se executa cada verbo do texto das cartas (`cardActions.ts`). Uma ação resolve-se na
 * hora ou deixa uma decisão pendente para o jogador. Não conhece carta nenhuma pelo id.
 */
import type { ActionName, CardAction } from "./cardActions.js";
import type { CardDefinition, CardEffects, PendingAction, PlayerState } from "./types.js";

/** O que uma ação enxerga e pode fazer. */
export interface ActionContext {
  player: PlayerState;
  /** A carta cujo texto está sendo executado. */
  card: CardDefinition;
  applyEffects: (effects: CardEffects) => void;
  setPending: (pending: PendingAction) => void;
  log: (line: string) => void;
}

type Handlers = {
  [Name in ActionName]: (context: ActionContext, action: Extract<CardAction, { do: Name }>) => void;
};

const ACTIONS: Handlers = {
  gain: ({ applyEffects }, { effects }) => applyEffects(effects),
  choose: ({ card, setPending }, { options }) =>
    setPending({ type: "choice", cardId: card.id, cardName: card.nomePt, options }),
  teleport: ({ card, setPending }) => setPending({ type: "teleport", cardId: card.id, cardName: card.nomePt }),
  // CONFIRMADO no manual oficial: "If you're asked to discard a card to get something,
  // you must actually discard a card to get it."
  discard: ({ player, card, setPending, log }, { prompt, then }) => {
    if (player.hand.length === 0) {
      log(`${player.name} não tinha carta pra descartar — efeito de ${card.nomePt} não aconteceu.`);
      return;
    }
    setPending({ type: "discard", cardId: card.id, cardName: card.nomePt, prompt, then });
  },
};

export function runAction(context: ActionContext, action: CardAction) {
  const handler = ACTIONS[action.do] as (c: ActionContext, a: CardAction) => void;
  handler(context, action);
}
