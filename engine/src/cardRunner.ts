/**
 * Executa o texto das cartas: os recursos, a fila de ações, os bônus que esperam uma
 * condição e o que acontece quando uma carta é revelada.
 */
import { runAction, type ActionContext, type CardGame } from "./actions.js";
import type { CardAction } from "./cardActions.js";
import { getCard } from "./cards.js";
import { CONDITIONS } from "./conditions.js";
import type { Dangers } from "./dangers.js";
import type { Rng } from "./deck.js";
import { returnBlackCubes } from "./dragon.js";
import { applyCardEffects } from "./effects.js";
import type { Journal } from "./journal.js";
import type { GameState } from "./state.js";
import { recordGains } from "./turnState.js";
import type { CardDefinition, CardEffects, PendingAction, PlayerState } from "./types.js";

export class CardRunner implements CardGame {
  readonly state: GameState;
  readonly rng: Rng;
  readonly journal: Journal;
  readonly dangers: Dangers;

  constructor(state: GameState, rng: Rng, journal: Journal, dangers: Dangers) {
    this.state = state;
    this.rng = rng;
    this.journal = journal;
    this.dangers = dangers;
  }

  /** Aplica efeitos de carta ou token (ver `effects.ts`) e anuncia a mudança de Clank!. */
  gain = (player: PlayerState, effects: CardEffects | undefined) => {
    if (!effects) return;
    const { clankChange } = applyCardEffects(player, effects, this.rng);
    if (clankChange !== 0) this.journal.emit({ type: "clankChanged", playerId: player.id, delta: clankChange });
    if (player === this.state.players[this.state.currentPlayerIndex]) {
      recordGains(this.state.turn, player, effects, clankChange);
    }
  };

  setPending = (pending: PendingAction) => {
    // Falha alto em vez de sobrescrever em silêncio uma decisão que o jogador ainda deve.
    if (this.state.pending) throw new Error(`Já existe uma decisão pendente ("${this.state.pending.cardName}").`);
    this.state.pending = pending;
  };

  /**
   * ARRIVE — CONFIRMADO no manual oficial: efeito aplicado a TODOS os jogadores quando a
   * carta é revelada na fileira, ANTES de qualquer ataque do dragão disparado por ela.
   */
  reveal = (card: CardDefinition) => {
    if (card.arriveEffects) {
      // "Cards that affect all players don't affect" quem saiu ou foi nocauteado.
      for (const player of this.state.players) {
        if (player.hasLeftDungeon || player.knockedOut) continue;
        this.gain(player, card.arriveEffects);
      }
      this.journal.log(`${card.nomePt} foi revelada na Fileira da Masmorra — efeito de chegada aplicado a todos os jogadores.`);
    }
    if (card.returnsDragonCubes) {
      const returned = returnBlackCubes(this.state.dragon, card.returnsDragonCubes);
      if (returned > 0) {
        this.journal.log(`${card.nomePt} foi revelada — ${returned} cubo(s) preto(s) volta(m) pro saco.`);
      }
    }
  };

  /** Põe as ações de uma carta no fim da fila. */
  schedule(cardId: string, actions: CardAction[] = []) {
    this.state.queue.push(...actions.map((action) => ({ cardId, action })));
  }

  /** Continuação de uma decisão: acontece antes do que já estava esperando. */
  resume(cardId: string, actions: CardAction[]) {
    this.state.queue.unshift(...actions.map((action) => ({ cardId, action })));
  }

  /** Os bônus da carta jogada valem assim que a condição valer, neste turno. */
  watchBonuses(card: CardDefinition) {
    card.playBonuses?.forEach((_bonus, index) => this.state.turn.waitingBonuses.push({ cardId: card.id, index }));
  }

  context(player: PlayerState, cardId: string): ActionContext {
    return { game: this, player, card: getCard(cardId) };
  }

  /**
   * Executa o que está na fila e os bônus que passaram a valer, até não sobrar nada ou o
   * jogador precisar decidir algo.
   */
  settle(player: PlayerState) {
    do {
      this.runQueue(player);
    } while (!this.stopped(player) && this.releaseBonus(player));
  }

  private stopped(player: PlayerState) {
    return this.state.pending !== null || player.knockedOut || this.state.phase === "ended";
  }

  private runQueue(player: PlayerState) {
    while (!this.stopped(player)) {
      const next = this.state.queue.shift();
      if (!next) return;
      runAction(this.context(player, next.cardId), next.action);
    }
  }

  /** Põe na fila o primeiro bônus cuja condição vale; diz se achou algum. */
  private releaseBonus(player: PlayerState): boolean {
    const { waitingBonuses } = this.state.turn;
    const ready = waitingBonuses.findIndex(({ cardId, index }) => {
      const card = getCard(cardId);
      return CONDITIONS[card.playBonuses![index].when].isMet(player, card);
    });
    if (ready === -1) return false;

    const [{ cardId, index }] = waitingBonuses.splice(ready, 1);
    const card = getCard(cardId);
    const bonus = card.playBonuses![index];
    if (bonus.description) {
      const { reason } = CONDITIONS[bonus.when];
      this.journal.log(`${player.name} ${reason} — ${card.nomePt} rendeu ${bonus.description}.`);
    }
    this.schedule(cardId, bonus.actions);
    return true;
  }
}
