/**
 * Como se executa cada verbo do texto das cartas (`cardActions.ts`). Uma ação resolve-se na
 * hora ou deixa uma decisão pendente para o jogador. Não conhece carta nenhuma pelo id.
 */
import type { ActionName, CardAction, PickTarget } from "./cardActions.js";
import { BOARD } from "./board.js";
import { getCard } from "./cards.js";
import type { Dangers } from "./dangers.js";
import type { Rng } from "./deck.js";
import type { Journal } from "./journal.js";
import { adjacentRoomIds } from "./movement.js";
import type { GameState } from "./state.js";
import { trashTargets } from "./trash.js";
import { hasSecretLeft } from "./treasures.js";
import { grantPerks } from "./turnState.js";
import type { CardDefinition, CardEffects, PendingAction, PlayerState } from "./types.js";

/** O que as cartas precisam da partida. Quem fornece é `cardRunner.ts`. */
export interface CardGame {
  readonly state: GameState;
  readonly rng: Rng;
  readonly journal: Journal;
  readonly dangers: Dangers;
  gain: (player: PlayerState, effects: CardEffects) => void;
  /** Efeitos de uma carta que acaba de aparecer na fileira. */
  reveal: (card: CardDefinition) => void;
  setPending: (pending: PendingAction) => void;
}

export interface ActionContext {
  game: CardGame;
  player: PlayerState;
  /** A carta cujo texto está sendo executado. */
  card: CardDefinition;
}

interface ActionRule<A> {
  run: (context: ActionContext, action: A) => void;
  /** Por que a ação não pode ser escolhida agora; ausente = sempre pode. */
  refusal?: (context: ActionContext, action: A) => string | null;
}

type Rules = { [Name in ActionName]: ActionRule<Extract<CardAction, { do: Name }>> };

/** Pede um alvo; sem nenhum possível, o efeito não acontece. */
function askTarget({ game, card, player }: ActionContext, prompt: string, targets: PickTarget[]) {
  if (targets.length === 0) {
    game.journal.log(`${player.name} não tinha o que escolher — efeito de ${card.nomePt} não aconteceu.`);
    return;
  }
  game.setPending({ type: "pick", cardId: card.id, cardName: card.nomePt, prompt, targets });
}

const rowTargets = ({ game }: ActionContext): PickTarget[] =>
  game.state.dungeonRow.slots.flatMap((cardId, slot) => (cardId ? [{ kind: "rowSlot" as const, slot, cardId }] : []));

const secretTargets = ({ game, player }: ActionContext): PickTarget[] =>
  adjacentRoomIds(player.roomId)
    .filter((roomId) => hasSecretLeft(game.state, BOARD.rooms[roomId]))
    .map((roomId) => ({ kind: "room" as const, roomId }));

const ownTargets = ({ game, player }: ActionContext) => trashTargets(player, game.state.turn.trashAtEnd);

const RULES: Rules = {
  gain: { run: ({ game, player }, { effects }) => game.gain(player, effects) },

  choose: {
    run: (context, { options }) => {
      const { game, card } = context;
      const offered = options.map((option) => {
        const unavailable = refusalOf(context, option.actions);
        return unavailable ? { ...option, unavailable } : option;
      });
      game.setPending({ type: "choice", cardId: card.id, cardName: card.nomePt, options: offered });
    },
  },

  teleport: {
    run: ({ game, card }) => game.setPending({ type: "teleport", cardId: card.id, cardName: card.nomePt }),
  },

  // CONFIRMADO no manual oficial: "If you're asked to discard a card to get something,
  // you must actually discard a card to get it."
  discard: {
    run: ({ game, player, card }, { prompt, then }) => {
      if (player.hand.length === 0) {
        game.journal.log(`${player.name} não tinha carta pra descartar — efeito de ${card.nomePt} não aconteceu.`);
        return;
      }
      game.setPending({ type: "discard", cardId: card.id, cardName: card.nomePt, prompt, then });
    },
  },

  // CONFIRMADO no manual oficial: "Cards that affect all players don't affect" quem já
  // saiu da masmorra ou foi nocauteado.
  affectOthers: {
    run: ({ game, player }, { effects }) => {
      for (const other of game.state.players) {
        if (other !== player && !other.hasLeftDungeon && !other.knockedOut) game.gain(other, effects);
      }
    },
  },

  dragonAttack: { run: ({ game }) => game.dangers.dragonAttack() },

  trash: {
    run: (context) => askTarget(context, "Escolha uma carta para jogar fora", ownTargets(context)),
    refusal: (context) => (ownTargets(context).length ? null : "Não há carta na área de jogo nem no descarte."),
  },

  trashAtTurnEnd: { run: ({ game }, { cardId }) => void game.state.turn.trashAtEnd.push(cardId) },

  buyFromReserve: {
    refusal: ({ game, player }, { cardId, gold }) => {
      if (player.gold < gold) return `Precisa de ${gold} de Ouro (você tem ${player.gold}).`;
      return (game.state.reserve.remaining[cardId] ?? 0) > 0 ? null : `${getCard(cardId).nomePt} esgotou na Reserva.`;
    },
    run: ({ game, player }, { cardId, count, gold }) => {
      const { remaining } = game.state.reserve;
      player.gold -= gold;
      for (let i = 0; i < count && (remaining[cardId] ?? 0) > 0; i++) {
        remaining[cardId] -= 1;
        player.discardPile.push(cardId);
        game.journal.log(`${player.name} pegou ${getCard(cardId).nomePt} na Reserva.`);
        game.journal.emit({ type: "cardAcquired", playerId: player.id, cardId, from: "reserve" });
      }
    },
  },

  replaceInRow: {
    run: (context) => askTarget(context, "Escolha uma carta da Masmorra para trocar", rowTargets(context)),
  },

  takeAdjacentSecret: {
    run: (context) => askTarget(context, "Escolha a sala vizinha do Segredo", secretTargets(context)),
    refusal: (context) => (secretTargets(context).length ? null : "Nenhuma sala vizinha tem Segredo."),
  },

  perk: { run: ({ game, player }, { perks }) => grantPerks(game.state.turn, player, perks) },
};

const ruleOf = (action: CardAction) => RULES[action.do] as ActionRule<CardAction>;

export const runAction = (context: ActionContext, action: CardAction) => ruleOf(action).run(context, action);

/** A primeira razão que impede esta sequência de ações, ou `null`. */
export function refusalOf(context: ActionContext, actions: CardAction[]): string | null {
  for (const action of actions) {
    const reason = ruleOf(action).refusal?.(context, action);
    if (reason) return reason;
  }
  return null;
}
