/**
 * Controlador da partida (GRASP): recebe as ações dos jogadores, confere se podem ser
 * feitas e coordena os módulos que conhecem cada regra.
 */
import { acquisitionOf, payForCard } from "./acquisition.js";
import { BOARD } from "./board.js";
import { getCard, RESERVE_INFINITE } from "./cards.js";
import { CONDITIONS } from "./conditions.js";
import { Dangers } from "./dangers.js";
import type { Rng } from "./deck.js";
import { returnBlackCubes } from "./dragon.js";
import { cardInSlot, refillSlot } from "./dungeonRow.js";
import { applyCardEffects } from "./effects.js";
import type { CardSource } from "./events.js";
import { finishIfOver } from "./gameEnd.js";
import { createJournal, type Journal } from "./journal.js";
import { buyFromMarket } from "./market.js";
import { payTunnel, requireAdjacentRoom } from "./movement.js";
import { PENDING_RULES } from "./pending.js";
import { ROOM_ENTRY_EFFECTS } from "./roomEntry.js";
import { createGameState } from "./setup.js";
import type { GameState } from "./state.js";
import { claimArtifact } from "./treasures.js";
import { clearTurnArea, drawNewHand, findNextPlayerIndex } from "./turn.js";
import type {
  CardDefinition,
  CardEffects,
  EffectChoiceOption,
  MarketItemId,
  PendingAction,
  PendingOf,
  PendingType,
  PlayerState,
} from "./types.js";

export class GameEngine {
  state: GameState;
  private rng: Rng;
  private journal: Journal;
  private dangers: Dangers;

  constructor(playerInfos: { id: string; name: string }[], rng: Rng = Math.random) {
    this.rng = rng;
    this.state = createGameState(playerInfos, rng);
    this.journal = createJournal(this.state);
    this.dangers = new Dangers(this.state, rng, this.journal);
  }

  get currentPlayer(): PlayerState {
    return this.state.players[this.state.currentPlayerIndex];
  }

  /** A partida está em andamento e é a vez deste jogador. */
  private requireTurn(playerId: string): PlayerState {
    if (this.state.phase === "ended") {
      throw new Error("A partida já terminou.");
    }
    const player = this.currentPlayer;
    if (player.id !== playerId) {
      throw new Error(`Não é a vez de ${playerId} — é a vez de ${player.name}.`);
    }
    return player;
  }

  /** Pode fazer uma ação comum: é a vez, está em jogo e não há decisão pendente. */
  private requireCurrentPlayer(playerId: string): PlayerState {
    const player = this.requireTurn(playerId);
    if (player.knockedOut) {
      throw new Error(`${player.name} está nocauteado e não pode jogar.`);
    }
    if (player.hasLeftDungeon) {
      throw new Error(`${player.name} já deixou a masmorra.`);
    }
    const { pending } = this.state;
    if (pending) throw new Error(PENDING_RULES[pending.type].blocked(player.name, pending.cardName));
    return player;
  }

  /**
   * Guarda das ações que RESOLVEM uma pendência: exige a vez e uma pendência daquele
   * tipo (não passa pelo bloqueio de `requireCurrentPlayer`, de propósito).
   */
  private requirePending<T extends PendingType>(playerId: string, type: T) {
    const player = this.requireTurn(playerId);
    const { pending } = this.state;
    if (pending?.type !== type) throw new Error(PENDING_RULES[type].missing);
    return { player, pending: pending as PendingOf<T> };
  }

  private setPending(pending: PendingAction) {
    // Falha alto em vez de sobrescrever em silêncio uma decisão que o jogador ainda deve.
    if (this.state.pending) throw new Error(`Já existe uma decisão pendente ("${this.state.pending.cardName}").`);
    this.state.pending = pending;
  }

  /** Converte uma opção de escolha (ícone+quantidade) no `CardEffects` equivalente, pra reusar `applyEffects`. */
  private effectsFromChoice(option: EffectChoiceOption): CardEffects {
    return { [option.icon]: option.amount };
  }

  /**
   * Aplica os efeitos normais de uma carta, OU — se ela tiver `choices` (escolha
   * "X -OU- Y") — cria um `PendingChoice` em vez de aplicar qualquer coisa direto. O
   * jogador precisa chamar `resolveChoice` antes de fazer qualquer outra ação.
   */
  private applyEffectsOrSetChoice(
    player: PlayerState,
    card: CardDefinition,
    effects: CardEffects | undefined,
    choices: EffectChoiceOption[] | undefined,
  ) {
    if (choices && choices.length > 0) {
      this.setPending({ type: "choice", cardId: card.id, cardName: card.nomePt, options: choices });
      return;
    }
    this.applyEffects(player, effects);
  }

  /**
   * Resolve uma escolha "X -OU- Y" pendente (ver `PendingChoice`) — só o jogador da vez
   * pode chamar, e só quando houver uma escolha pendente pra ele. Não passa pelo guard
   * normal de `requireCurrentPlayer` de propósito (esse guard bloqueia justamente
   * enquanto há uma escolha pendente).
   */
  resolveChoice(playerId: string, optionIndex: number) {
    const { player, pending } = this.requirePending(playerId, "choice");
    const option = Number.isInteger(optionIndex) ? pending.options[optionIndex] : undefined;
    if (!option) throw new Error(`Opção ${optionIndex} inválida (a carta tem ${pending.options.length} opções).`);

    this.applyEffects(player, this.effectsFromChoice(option));
    this.journal.log(`${player.name} escolheu "${option.label}" em ${pending.cardName}.`);
    this.state.pending = null;
  }

  /**
   * Resolve um "descarte uma carta pra comprar N" pendente (ver `PendingDiscardChoice`,
   * ex: Sleight of Hand) — mesmo padrão de `resolveChoice`, não passa pelo guard normal
   * de `requireCurrentPlayer` de propósito. `discardCardId` precisa estar na mão atual
   * (a carta que criou o pendente já saiu da mão antes disso, ver `playCard`).
   */
  resolveDiscardChoice(playerId: string, discardCardId: string) {
    const { player, pending } = this.requirePending(playerId, "discard");
    const handIndex = player.hand.indexOf(discardCardId);
    if (handIndex === -1) throw new Error(`${discardCardId} não está na mão de ${player.name}.`);

    const discardedCard = getCard(discardCardId);
    player.hand.splice(handIndex, 1);
    player.discardPile.push(discardCardId);
    this.applyEffects(player, { drawCards: pending.drawCount });
    this.journal.log(`${player.name} descartou ${discardedCard.nomePt} (${pending.cardName}) e comprou ${pending.drawCount} carta(s).`);
    this.state.pending = null;
  }

  /**
   * Chamado logo depois de aplicar os efeitos normais de uma carta (jogar/adquirir/
   * vencer) — se ela conceder Teleporte (ver `CardDefinition.grantsTeleport`), cria um
   * `PendingTeleport` em vez de mover na hora (o jogador escolhe a sala com
   * `teleportTo`). Também cobre o teleporte condicional (`CardDefinition.teleportWhen`).
   */
  private maybeGrantTeleport(player: PlayerState, card: CardDefinition) {
    if (this.state.pending) return;
    const grants =
      card.grantsTeleport || (card.teleportWhen !== undefined && CONDITIONS[card.teleportWhen].isMet(player));
    if (!grants) return;
    this.setPending({ type: "teleport", cardId: card.id, cardName: card.nomePt });
  }

  /**
   * Resolve um Teleporte pendente (ver `PendingTeleport`) — move o jogador pra uma sala
   * ADJACENTE (mesmo grafo de túneis de `movePlayer`), mas ignorando custo de Boots/
   * monstro/cadeado (CONFIRMADO no texto oficial de todas as cartas de Teleporte:
   * "teleport to an adjacent room", sem nenhuma menção a pagar custo de túnel). Aplica
   * os mesmos efeitos de ENTRAR na sala de destino que `movePlayer` (ver
   * `applyRoomEntryEffects`). Não passa pelo guard normal de `requireCurrentPlayer` de
   * propósito, igual a `resolveChoice`.
   */
  teleportTo(playerId: string, toRoomId: string) {
    const { player, pending } = this.requirePending(playerId, "teleport");
    requireAdjacentRoom(player.roomId, toRoomId);

    this.journal.emit({ type: "playerMoved", playerId, from: player.roomId, to: toRoomId, by: "teleport" });
    this.enterRoom(player, toRoomId);
    this.journal.log(`${player.name} teleportou para ${BOARD.rooms[toRoomId]?.name ?? toRoomId} usando ${pending.cardName}.`);
    this.state.pending = null;
    finishIfOver(this.state, this.journal);
  }

  /** Aplica efeitos de carta ou token (ver `effects.ts`) e anuncia a mudança de Clank!. */
  private applyEffects(player: PlayerState, effects: CardEffects | undefined) {
    if (!effects) return;
    const { clankChange } = applyCardEffects(player, effects, this.rng);
    if (clankChange !== 0) this.journal.emit({ type: "clankChanged", playerId: player.id, delta: clankChange });
  }

  /**
   * Anda por um túnel até uma sala vizinha. Custos e bloqueios em `movement.ts`; o que a
   * sala faz ao receber o jogador, em `roomEntry.ts`.
   */
  movePlayer(playerId: string, toRoomId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const damage = payTunnel(player, toRoomId);

    this.journal.emit({ type: "playerMoved", playerId, from: player.roomId, to: toRoomId, by: "tunnel" });
    if (damage > 0) {
      this.dangers.damage(player, damage, "tunnel");
      this.journal.log(`${player.name} levou ${damage} de dano passando por um túnel com monstro.`);
    }
    this.enterRoom(player, toRoomId);
    finishIfOver(this.state, this.journal);
  }

  /** Coloca o peão na sala e aplica os efeitos de chegada (ver `roomEntry.ts`). */
  private enterRoom(player: PlayerState, roomId: string) {
    player.roomId = roomId;
    const room = BOARD.rooms[roomId];
    if (!room) return;
    const entry = {
      state: this.state,
      player,
      room,
      rng: this.rng,
      applyEffects: (effects: CardEffects) => this.applyEffects(player, effects),
    };
    for (const effect of ROOM_ENTRY_EFFECTS) {
      const outcome = effect(entry);
      if (!outcome) continue;
      this.journal.log(outcome.log);
      this.journal.emit(outcome.event);
    }
  }

  /**
   * Sai da masmorra pela Entrada — fica fora de jogo pro resto da partida. Se for a
   * primeira pessoa a sair, começa a Trilha de Contagem Regressiva (ver countdown.ts).
   * Encerra o turno automaticamente (não tem mais o que fazer depois de sair).
   *
   * CONFIRMADO pelo usuário via playtest do jogo físico (2026-07-28): só pode sair
   * carregando pelo menos 1 Artefato — de mãos vazias, o jogador é obrigado a
   * continuar na masmorra (voltar mais fundo ou arriscar ficar até ser nocauteado).
   * Como não existe mecanismo pra "largar" um Artefato, e ninguém sai sem um, o bônus
   * de Mastery (ver `scoring.ts`) passa a valer pra TODO mundo que sai por
   * aqui — antes disso, dava pra sair sem nada e só não ganhar o bônus.
   */
  leaveDungeon(playerId: string) {
    const player = this.requireCurrentPlayer(playerId);
    if (player.roomId !== BOARD.entranceRoomId) {
      throw new Error(`Só dá pra sair da masmorra pela ${BOARD.rooms[BOARD.entranceRoomId].name}.`);
    }
    if (player.artifactsCarried <= 0) {
      throw new Error(`Só dá pra sair da masmorra carregando pelo menos 1 Artefato.`);
    }

    player.hasLeftDungeon = true;
    this.journal.log(`${player.name} escapou da masmorra!`);
    this.journal.emit({ type: "playerEscaped", playerId });
    this.dangers.startCountdownIfNeeded(player);

    finishIfOver(this.state, this.journal);
    if (this.state.phase !== "ended") {
      this.advanceTurn();
    }
  }

  /** Compra um item do Mercado (Chave-mestra, Mochila ou Coroa) pagando Gold — só numa sala de Mercado. */
  buyMarketItem(playerId: string, item: MarketItemId) {
    const player = this.requireCurrentPlayer(playerId);
    const room = BOARD.rooms[player.roomId];
    if (!room?.isMarket) {
      throw new Error(`Precisa estar numa sala de Mercado pra comprar (está em ${room?.name ?? player.roomId}).`);
    }
    const bought = buyFromMarket(item, player, this.state.market);
    this.journal.log(bought.log);
    this.journal.emit({ type: "itemBought", playerId, item: bought.item });
  }

  /** Pega o Artefato da sala atual (regras em `treasures.ts`). */
  takeArtifact(playerId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const room = BOARD.rooms[player.roomId];
    const value = claimArtifact(this.state, player, room);
    this.journal.log(`${player.name} pegou um artefato (${value} pontos) em ${room.name}! O dragão está mais irritado.`);
    this.journal.emit({ type: "treasureObtained", playerId, roomId: room.id, treasure: { kind: "artifact", value } });
  }

  /** Joga uma carta da mão (por id) — aplica os efeitos e move pro monte "jogadas nesta rodada". */
  playCard(playerId: string, cardId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const handIndex = player.hand.indexOf(cardId);
    if (handIndex === -1) throw new Error(`${cardId} não está na mão de ${player.name}.`);

    const card = getCard(cardId);
    player.hand.splice(handIndex, 1);
    player.playedThisTurn.push(cardId);
    // CONFIRMADO pelo usuário via playtest: precisa dar pra acompanhar o que os outros
    // jogadores estão fazendo (carta jogada, recursos ganhos), não só o resultado final.
    this.journal.log(`${player.name} jogou ${card.nomePt}.`);
    this.journal.emit({ type: "cardPlayed", playerId, cardId });
    this.applyEffectsOrSetChoice(player, card, card.playEffects, card.playChoices);
    this.maybeGrantTeleport(player, card);
    this.applyPlayBonuses(player, card);
    this.requireDiscardIfNeeded(player, card);
  }

  /**
   * CONFIRMADO no manual oficial: "Discard a card to draw two cards." A carta jogada já
   * saiu da mão — se sobrar pelo menos 1, o jogador escolhe qual descartar (ver
   * `resolveDiscardChoice`); com a mão vazia o efeito não acontece ("If you don't have a
   * card in your hand to discard, you don't get to draw two cards").
   */
  private requireDiscardIfNeeded(player: PlayerState, card: CardDefinition) {
    if (!card.discardToDrawCount) return;
    if (player.hand.length === 0) {
      this.journal.log(`${player.name} não tinha carta pra descartar — efeito de ${card.nomePt} não aconteceu.`);
      return;
    }
    this.setPending({ type: "discard", cardId: card.id, cardName: card.nomePt, drawCount: card.discardToDrawCount });
  }

  /**
   * Joga TODAS as cartas da mão, na ordem, numa única operação atômica — pedido do
   * usuário via playtest (2026-07-28), "botão pra usar todas as cartas de uma vez".
   * UMA chamada só em vez do client mandar `playCard` várias vezes em sequência evita
   * N round-trips desnecessários pro servidor (a causa raiz do bug de "cartas fantasma"
   * era outra — ver comentário no client em `GameScreen.tsx` sobre o AnimatePresence —
   * mas continuar atômico aqui ainda é a escolha certa por simplicidade e performance).
   * Para automaticamente (sem erro) se alguma carta gerar uma escolha pendente ou um
   * Teleporte pendente — não dá pra continuar jogando até isso ser resolvido.
   */
  playAllCards(playerId: string) {
    const player = this.requireCurrentPlayer(playerId);
    while (player.hand.length > 0 && !this.state.pending) {
      this.playCard(playerId, player.hand[0]);
    }
  }

  /** Aplica os bônus condicionais da carta jogada (ver `CardDefinition.playBonuses`). */
  private applyPlayBonuses(player: PlayerState, card: CardDefinition) {
    for (const bonus of card.playBonuses ?? []) {
      const condition = CONDITIONS[bonus.when];
      if (!condition.isMet(player)) continue;
      this.applyEffects(player, bonus.effects);
      this.journal.log(`${player.name} ${condition.reason} — ${card.nomePt} rendeu ${bonus.description}.`);
    }
  }

  /** Compra uma carta da Dungeon Row pagando Skill. */
  acquireCard(playerId: string, slotIndex: number) {
    const player = this.requireCurrentPlayer(playerId);
    const card = cardInSlot(this.state.dungeonRow, slotIndex);
    if (card.kind === "monster") throw new Error(`${card.nomePt} é um monstro — use fightMonster.`);
    this.takeFromRow(player, card, slotIndex);
  }

  /** Luta um monstro da Dungeon Row pagando Swords. */
  fightMonster(playerId: string, slotIndex: number) {
    const player = this.requireCurrentPlayer(playerId);
    const card = cardInSlot(this.state.dungeonRow, slotIndex);
    if (card.kind !== "monster") throw new Error(`${card.nomePt} não é um monstro — use acquireCard.`);
    this.takeFromRow(player, card, slotIndex);
  }

  /** Paga, guarda a carta no lugar certo, aplica o que ela dá e repõe a posição. */
  private takeFromRow(player: PlayerState, card: CardDefinition, slotIndex: number) {
    payForCard(player, card);
    const pile = acquisitionOf(card).joinsDeck ? player.discardPile : this.state.dungeonRow.discardPile;
    pile.push(card.id);
    this.gainCard(player, card, "dungeonRow");
    this.refillDungeonSlot(slotIndex);
    this.passTurnIfKnockedOut(player);
  }

  /**
   * Obtém uma carta da Reserva (pilhas fixas ao lado da Dungeon Row). Monstros (ex:
   * Goblin) pagam Swords e podem ser lutados várias vezes por turno; as demais pagam
   * Skill, vão para o descarte do jogador e consomem uma cópia da pilha.
   */
  acquireFromReserve(playerId: string, cardId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const card = getCard(cardId);
    const remaining = this.state.reserve.remaining[cardId] ?? 0;
    if (remaining <= 0) throw new Error(`${card.nomePt} esgotou na Reserva.`);

    payForCard(player, card);
    if (acquisitionOf(card).joinsDeck) player.discardPile.push(cardId);
    this.gainCard(player, card, "reserve");
    if (!RESERVE_INFINITE.has(cardId)) this.state.reserve.remaining[cardId] = remaining - 1;
  }

  /** O que acontece quando uma carta é comprada ou um monstro é vencido. */
  private gainCard(player: PlayerState, card: CardDefinition, from: CardSource) {
    const how = acquisitionOf(card);
    const origin = from === "reserve" ? "Reserva" : "Dungeon Row";
    this.journal.log(`${player.name} ${how.verb} ${card.nomePt} ${how.preposition} ${origin}.`);
    this.journal.emit({ type: how.eventType, playerId: player.id, cardId: card.id, from });
    this.applyEffectsOrSetChoice(player, card, card.acquireEffects, card.acquireChoices);
    if (how.mayTeleport) this.maybeGrantTeleport(player, card);
  }

  /**
   * ARRIVE — CONFIRMADO no manual oficial: efeito aplicado a TODOS os jogadores quando a
   * carta é revelada pra repor a Dungeon Row, executado ANTES de qualquer Dragon Attack
   * disparado pela mesma reposição (ver `refillDungeonSlot`). Ex: Watcher/Overlord/
   * Archoverlord dão "+1 Clank!" a todos ao serem revelados.
   */
  private applyArriveEffects(card: CardDefinition) {
    if (card.arriveEffects) {
      // CONFIRMADO no manual oficial: "Cards that affect all players don't affect"
      // quem já saiu da masmorra ou foi nocauteado.
      for (const player of this.state.players) {
        if (player.hasLeftDungeon || player.knockedOut) continue;
        this.applyEffects(player, card.arriveEffects);
      }
      this.journal.log(`${card.nomePt} foi revelada na Dungeon Row — efeito de chegada aplicado a todos os jogadores.`);
    }
    if (card.returnsDragonCubes) {
      const returned = returnBlackCubes(this.state.dragon, card.returnsDragonCubes);
      if (returned > 0) {
        this.journal.log(`${card.nomePt} foi revelada — ${returned} cubo(s) preto(s) volta(m) pro saco.`);
      }
    }
  }

  private refillDungeonSlot(slotIndex: number) {
    const card = refillSlot(this.state.dungeonRow, slotIndex, this.rng);
    if (!card) return;
    this.applyArriveEffects(card);
    if (card.triggersDragonAttack) this.dangers.dragonAttack();
  }

  /**
   * Descarta cartas jogadas, compra 5 novas, zera recursos do turno e passa a vez.
   *
   * CONFIRMADO no manual oficial (2026-07-28): "You start each of your turns with five
   * cards in your hand, and you'll play them all in any order you choose" + o exemplo
   * de turno completo termina com "Having played all cards in her hand and used all the
   * resources she can, the green player ends her turn" — jogar a mão inteira é parte do
   * turno normal, não uma escolha opcional. Por isso `endTurn` exige mão vazia (use
   * `playCard`/`playAllCards` primeiro).
   */
  endTurn(playerId: string) {
    const player = this.requireCurrentPlayer(playerId);
    if (player.hand.length > 0) {
      throw new Error(`${player.name} precisa jogar todas as cartas da mão antes de terminar o turno.`);
    }

    clearTurnArea(player);
    drawNewHand(player, this.rng);

    this.advanceTurn();
  }

  /**
   * Chamar ao FIM de toda ação que pode causar dano ao próprio jogador da vez. Quem foi
   * nocauteado não joga mais (regra oficial), então a vez precisa passar sozinha: sem isso
   * ele não poderia encerrar o turno e ninguém mais jogaria.
   */
  private passTurnIfKnockedOut(player: PlayerState) {
    if (this.state.phase === "ended" || !player.knockedOut || this.currentPlayer !== player) return;
    this.state.pending = null;
    clearTurnArea(player);
    this.journal.log(`${player.name} foi nocauteado no próprio turno — a vez passou.`);
    this.advanceTurn();
  }

  private advanceTurn() {
    const next = findNextPlayerIndex(this.state, (player) => this.dangers.countdownTurn(player));
    if (next === null) return;
    this.state.currentPlayerIndex = next;
    this.state.turnNumber += 1;
    this.journal.emit({ type: "turnChanged", playerId: this.currentPlayer.id, turnNumber: this.state.turnNumber });
  }
}
