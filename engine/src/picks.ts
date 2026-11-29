/** O que acontece com cada tipo de alvo que o jogador aponta (ver `PickTarget`). */
import type { ActionContext } from "./actions.js";
import { BOARD } from "./board.js";
import type { PickTarget } from "./cardActions.js";
import { getCard } from "./cards.js";
import { refillSlot } from "./dungeonRow.js";
import { secretToken } from "./roomEntry.js";
import { trashChosen } from "./trash.js";

type Resolvers = {
  [Kind in PickTarget["kind"]]: (context: ActionContext, target: Extract<PickTarget, { kind: Kind }>) => void;
};

const RESOLVERS: Resolvers = {
  ownCard: ({ game, player }, target) => {
    trashChosen(game.state.turn.trashAtEnd, player, target);
    game.journal.log(`${player.name} jogou fora ${getCard(target.cardId).nomePt}.`);
    game.journal.emit({ type: "cardTrashed", playerId: player.id, cardId: target.cardId });
  },

  // Texto da carta: "If the new card has a dragon attack symbol, ignore it." O efeito de
  // chegada vale, porque a carta foi revelada.
  rowSlot: ({ game, player }, { slot, cardId }) => {
    const row = game.state.dungeonRow;
    row.discardPile.push(cardId);
    const revealed = refillSlot(row, slot, game.rng);
    game.journal.log(
      `${player.name} trocou ${getCard(cardId).nomePt} na Fileira da Masmorra${revealed ? ` por ${revealed.nomePt}` : ""}.`,
    );
    game.journal.emit({ type: "rowCardReplaced", playerId: player.id, oldCardId: cardId, newCardId: revealed?.id ?? null });
    if (revealed) game.reveal(revealed);
  },

  room: ({ game, player }, { roomId }) => {
    const outcome = secretToken({
      state: game.state,
      turn: game.state.turn,
      player,
      room: BOARD.rooms[roomId],
      rng: game.rng,
      applyEffects: (effects) => game.gain(player, effects),
    });
    if (!outcome) return;
    game.journal.log(outcome.log);
    game.journal.emit(outcome.event);
  },
};

export function resolveTarget(context: ActionContext, target: PickTarget) {
  const resolve = RESOLVERS[target.kind] as (c: ActionContext, t: PickTarget) => void;
  resolve(context, target);
}
