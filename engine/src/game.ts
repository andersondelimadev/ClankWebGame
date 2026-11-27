import {
  buildDungeonDeck,
  getCard,
  RESERVE_INFINITE,
  RESERVE_STARTING_COUNTS,
} from "./cards.js";
import { BOARD } from "./board.js";
import { CONDITIONS } from "./conditions.js";
import { advanceCountdown, startCountdown } from "./countdown.js";
import { buyFromMarket } from "./market.js";
import { payTunnel, requireAdjacentRoom } from "./movement.js";
import { PENDING_RULES } from "./pending.js";
import { drawCards, shuffle, type Rng } from "./deck.js";
import { createDragon, cubesPerAttack, drawCubes, returnBlackCubes } from "./dragon.js";
import type { DamageSource, GameEvent } from "./events.js";
import { createPlayer, drawHand, HAND_SIZE } from "./player.js";
import { ROOM_ENTRY_EFFECTS } from "./roomEntry.js";
import { computeFinalScores, pickWinner } from "./scoring.js";
import { claimArtifact } from "./treasures.js";
import type {
  CardDefinition,
  CardEffects,
  CountdownState,
  EffectChoiceOption,
  MarketItemId,
  MarketState,
  PendingAction,
  PendingOf,
  PendingType,
  PlayerState,
  ReserveState,
  TreasureState,
} from "./types.js";
import {
  CROWN_VALUES,
  COUNTDOWN_TRACK_SIZE,
  emptyResources,
  HEALTH_TRACK_SIZE,
} from "./types.js";

/** CONFIRMADO no manual oficial: "Shuffle the Dungeon Deck and deal six cards..." */
export const DUNGEON_ROW_SIZE = 6;


/**
 * Artefatos excluídos do jogo com menos de 4 jogadores — CONFIRMADO no manual oficial:
 * "With 3 players, return one Artifact to the box. With 2 players, return two
 * Artifacts." (sorteados aleatoriamente antes da colocação). Como `board.ts` fixa os
 * Artefatos em salas específicas (não é um baralho), aqui "devolver pra caixa" é
 * modelado marcando a sala como já reivindicada desde o início (`claimedArtifacts`
 * reaproveitado) — o efeito pro jogador é idêntico: o token nunca aparece disponível.
 */
function excludedArtifactRooms(playerCount: number, rng: Rng): Record<string, boolean> {
  const toExclude = playerCount === 2 ? 2 : playerCount === 3 ? 1 : 0;
  if (toExclude <= 0) return {};
  const artifactRoomIds = Object.values(BOARD.rooms)
    .filter((room) => room.artifactValue !== undefined)
    .map((room) => room.id);
  const shuffled = shuffle(artifactRoomIds, rng);
  const excluded: Record<string, boolean> = {};
  for (const roomId of shuffled.slice(0, toExclude)) excluded[roomId] = true;
  return excluded;
}

/**
 * Clank! inicial na Área de Clank de cada jogador, por ordem de turno — CONFIRMADO no
 * manual oficial: "The first player places 3 Clank! cubes... The second player places
 * 2 Clank!... The third and fourth players (if there are any) place 1 Clank! and 0
 * Clank!, respectively." Compensa quem joga depois no primeiro turno ter menos chance
 * de ter Clank! acumulado antes do primeiro ataque do dragão.
 */
const STARTING_CLANK_BY_POSITION = [3, 2, 1, 0];

/**
 * Monta a Dungeon Row inicial (6 cartas) — CONFIRMADO no manual oficial: "If any of
 * those cards have the Dragon Attack symbol..., replace them with other cards until
 * none of them show the symbol, then shuffle any replaced cards back into the Dungeon
 * Deck." Sem isso, a primeira reposição do turno 1 podia disparar um ataque do dragão
 * antes de qualquer jogador ter feito Clank! algum.
 */
function dealInitialDungeonRow(shuffledDeck: string[], rng: Rng): { slots: (string | null)[]; drawPile: string[] } {
  const remaining = [...shuffledDeck];
  const slots: string[] = [];
  const replaced: string[] = [];
  while (slots.length < DUNGEON_ROW_SIZE && remaining.length > 0) {
    const cardId = remaining.shift()!;
    if (getCard(cardId).triggersDragonAttack) {
      replaced.push(cardId);
    } else {
      slots.push(cardId);
    }
  }
  const drawPile = replaced.length > 0 ? shuffle([...remaining, ...replaced], rng) : remaining;
  const paddedSlots: (string | null)[] = [...slots];
  while (paddedSlots.length < DUNGEON_ROW_SIZE) paddedSlots.push(null); // nunca deveria faltar carta, mas não trava se faltar
  return { slots: paddedSlots, drawPile };
}

export interface DungeonRowState {
  /** 5 posições visíveis; null enquanto o monte de compra estiver vazio. */
  slots: (string | null)[];
  drawPile: string[];
  discardPile: string[];
}

export interface GameState extends CountdownState, TreasureState {
  players: PlayerState[];
  currentPlayerIndex: number;
  dungeonRow: DungeonRowState;
  reserve: ReserveState;
  market: MarketState;
  turnNumber: number;
  phase: "playing" | "ended";
  log: string[];
  /** Tudo o que aconteceu, em ordem; só cresce (como o `log`). Ver `events.ts`. */
  events: GameEvent[];
  /** Pontuação final por jogador — só definida quando `phase === "ended"`. */
  finalScores?: Record<string, number>;
  /**
   * Decisão pendente do jogador da vez (escolha, teleporte ou descarte). Enquanto não for
   * `null`, nenhuma outra ação é permitida (ver `requireCurrentPlayer`).
   */
  pending: PendingAction | null;
}

export class GameEngine {
  state: GameState;
  private rng: Rng;

  constructor(playerInfos: { id: string; name: string }[], rng: Rng = Math.random) {
    if (playerInfos.length < 1) throw new Error("Precisa de ao menos 1 jogador.");
    this.rng = rng;

    const players = playerInfos.map((p) => createPlayer(p.id, p.name, rng));
    // CONFIRMADO no manual oficial: "The first player places 3 Clank! cubes... The
    // second player places 2 Clank!... The third and fourth players (if there are any)
    // place 1 Clank! and 0 Clank!, respectively." — compensa quem joga depois ter mais
    // chance de gerar Clank! coletivo antes do primeiro ataque do dragão.
    players.forEach((p, i) => {
      p.clank = Math.max(0, STARTING_CLANK_BY_POSITION[i] ?? 0);
    });

    const shuffledDeck = shuffle(buildDungeonDeck(), rng);
    const { slots, drawPile: dungeonDeck } = dealInitialDungeonRow(shuffledDeck, rng);

    this.state = {
      players: players.map((p) => drawHand(p, rng)),
      currentPlayerIndex: 0,
      dungeonRow: { slots, drawPile: dungeonDeck, discardPile: [] },
      reserve: { remaining: { ...RESERVE_STARTING_COUNTS } },
      dragon: createDragon(playerInfos.length),
      market: { masterKeysRemaining: 2, backpacksRemaining: 2, crownsAvailable: [...CROWN_VALUES] },
      claimedArtifacts: excludedArtifactRooms(playerInfos.length, rng),
      claimedMonkeyIdols: {},
      claimedSecrets: {},
      turnNumber: 1,
      phase: "playing",
      log: [],
      events: [],
      countdownTrack: 0,
      countdownPlayerId: null,
      pending: null,
    };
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
    const option = pending.options[optionIndex];
    if (!option) throw new Error(`Opção ${optionIndex} inválida (a carta tem ${pending.options.length} opções).`);

    this.applyEffects(player, this.effectsFromChoice(option));
    this.pushLog(`${player.name} escolheu "${option.label}" em ${pending.cardName}.`);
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
    const { drawn, drawPile, discardPile } = drawCards(player.drawPile, player.discardPile, pending.drawCount, this.rng);
    player.hand.push(...drawn);
    player.drawPile = drawPile;
    player.discardPile = discardPile;
    this.pushLog(`${player.name} descartou ${discardedCard.nomePt} (${pending.cardName}) e comprou ${pending.drawCount} carta(s).`);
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

    this.emit({ type: "playerMoved", playerId, from: player.roomId, to: toRoomId, by: "teleport" });
    this.enterRoom(player, toRoomId);
    this.pushLog(`${player.name} teleportou para ${BOARD.rooms[toRoomId]?.name ?? toRoomId} usando ${pending.cardName}.`);
    this.state.pending = null;
    this.checkGameEnd();
  }

  /**
   * CONFIRMADO no manual oficial: "For each negative Clank! you get, remove one of
   * your Clank! from the Clank! Area. If you don't have enough Clank! there, you can
   * instead avoid adding Clank! later in the turn if an effect would make you do so.
   * Any leftover negative Clank! is lost when your turn ends." Ou seja, Clank!
   * negativo que sobra (jogador já em 0) não é simplesmente descartado — vira um
   * crédito (`pendingClankOffset`) que cancela Clank! positivo de cartas jogadas
   * DEPOIS na mesma mão, e só é perdido no fim do turno (ver `endTurn`).
   */
  private applyClankDelta(player: PlayerState, delta: number) {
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

  private applyEffects(player: PlayerState, effects: CardEffects | undefined) {
    if (!effects) return;
    if (effects.skill) player.resources.skill += effects.skill;
    if (effects.swords) player.resources.swords += effects.swords;
    if (effects.boots) player.resources.boots += effects.boots;
    if (effects.gold) player.gold += effects.gold;
    if (effects.clank) this.applyClankDelta(player, effects.clank);
    if (effects.heal) player.damage = Math.max(0, player.damage - effects.heal);
    if (effects.drawCards) {
      const { drawn, drawPile, discardPile } = drawCards(
        player.drawPile,
        player.discardPile,
        effects.drawCards,
        this.rng,
      );
      player.hand.push(...drawn);
      player.drawPile = drawPile;
      player.discardPile = discardPile;
    }
  }

  /**
   * Algumas cartas só podem ser adquiridas/enfrentadas numa sala com determinada flag
   * (ex: "Deep" = só nas Profundezas; Crystal Golem/Crystal Kobold = só na Caverna de
   * Cristal). CONFIRMADO no manual oficial e em fotos das cartas físicas.
   */
  private checkRoomRequirement(player: PlayerState, card: CardDefinition) {
    if (!card.requiresRoomFlag) return;
    const room = BOARD.rooms[player.roomId];
    if (!room?.[card.requiresRoomFlag]) {
      throw new Error(
        `${card.nomePt} só pode ser adquirida/enfrentada numa sala do tipo "${card.requiresRoomFlag}" (você está em ${room?.name ?? player.roomId}).`,
      );
    }
  }

  private emit(event: GameEvent) {
    this.state.events.push(event);
  }

  private damagePlayer(player: PlayerState, amount: number, source: DamageSource) {
    const before = player.damage;
    player.damage = Math.min(HEALTH_TRACK_SIZE, player.damage + amount);
    if (player.damage > before) {
      this.emit({ type: "playerDamaged", playerId: player.id, amount: player.damage - before, source });
    }
    if (player.damage >= HEALTH_TRACK_SIZE && !player.knockedOut) {
      player.knockedOut = true;
      this.pushLog(`${player.name} foi nocauteado!`);
      this.emit({ type: "playerKnockedOut", playerId: player.id });
      this.startCountdownIfNeeded(player);
    }
  }

  private startCountdownIfNeeded(player: PlayerState) {
    if (!startCountdown(this.state, player.id)) return;
    this.pushLog(`${player.name} foi o primeiro a sair da masmorra ou ser nocauteado — a Trilha de Contagem Regressiva começou.`);
    this.emit({ type: "countdownAdvanced", playerId: player.id, space: this.state.countdownTrack });
  }

  /**
   * Move o jogador por um túnel até uma sala vizinha. Túnel com pegada custa 2 Boots
   * em vez de 1. Túnel com monstro: paga Swords automaticamente se o jogador tiver o
   * suficiente; senão, leva 1 de dano (regra oficial: "gaste uma espada ou sofra um
   * ferimento" — aqui a espada é paga automaticamente quando disponível). Entrar numa
   * sala com Fonte de Cura (CONFIRMADO no manual oficial) cura 1 de dano na hora.
   * Entrar numa Caverna de Cristal (CONFIRMADO no manual oficial) esgota os Boots
   * restantes — não dá mais pra mover de novo neste turno (só via Teleporte, que
   * ignora custo de Boots — ver `teleportTo`).
   */
  movePlayer(playerId: string, toRoomId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const damage = payTunnel(player, toRoomId);

    this.emit({ type: "playerMoved", playerId, from: player.roomId, to: toRoomId, by: "tunnel" });
    if (damage > 0) {
      this.damagePlayer(player, damage, "tunnel");
      this.pushLog(`${player.name} levou ${damage} de dano passando por um túnel com monstro.`);
    }
    this.enterRoom(player, toRoomId);
    this.checkGameEnd();
    this.passTurnIfKnockedOut(player);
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
      this.pushLog(outcome.log);
      this.emit(outcome.event);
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
   * de Mastery (ver `computeFinalScores` em scoring.ts) passa a valer pra TODO mundo que sai por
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
    this.pushLog(`${player.name} escapou da masmorra!`);
    this.emit({ type: "playerEscaped", playerId });
    this.startCountdownIfNeeded(player);

    this.checkGameEnd();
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
    this.pushLog(buyFromMarket(item, player, this.state.market));
  }

  /** Pega o Artefato da sala atual (regras em `treasures.ts`). */
  takeArtifact(playerId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const room = BOARD.rooms[player.roomId];
    const value = claimArtifact(this.state, player, room);
    this.pushLog(`${player.name} pegou um artefato (${value} pontos) em ${room.name}! O dragão está mais irritado.`);
    this.emit({ type: "treasureObtained", playerId, roomId: room.id, treasure: { kind: "artifact", value } });
  }

  /**
   * PERIGO (Danger) — CONFIRMADO no manual oficial: cada carta com esse marcador
   * presente na Dungeon Row soma +1 cubo extra em TODO ataque do dragão, enquanto
   * ficar lá sem ser adquirida/vencida. Reserva não conta (regra é só "in the Dungeon Row").
   */
  private countDangerCards(): number {
    return this.state.dungeonRow.slots.filter((id) => id && getCard(id).isDanger).length;
  }

  /**
   * Coordena um ataque: o dragão sorteia (ver `dragon.ts`) e aqui cada cubo vira
   * consequência. Cada cubo de jogador = 1 dano. Soma `extraCubes` (Contagem Regressiva)
   * e +1 por carta com PERIGO atualmente na Dungeon Row.
   */
  private triggerDragonAttack(extraCubes = 0) {
    const drawCount = cubesPerAttack(this.state.dragon, extraCubes + this.countDangerCards());
    if (drawCount === 0) return;

    const cubes = drawCubes(this.state.dragon, this.state.players, drawCount, this.rng);
    this.emit({ type: "dragonAttacked", cubes });

    const damagedNames: string[] = [];
    for (const ownerId of cubes) {
      const player = this.state.players.find((p) => p.id === ownerId);
      // CONFIRMADO no manual oficial: jogador que já saiu da masmorra ou foi nocauteado
      // é tratado como cubo preto se seu cubo for sorteado — sem dano.
      if (!player || player.hasLeftDungeon || player.knockedOut) continue;
      this.damagePlayer(player, 1, "dragon");
      damagedNames.push(player.name);
    }

    const blackDrawn = cubes.filter((owner) => owner === null).length;
    this.pushLog(
      `O dragão atacou! ${drawCount} cubo(s) sorteado(s): ${damagedNames.length > 0 ? damagedNames.join(", ") + " levou(aram) dano" : "nenhum jogador atingido"}${blackDrawn > 0 ? ` (${blackDrawn} preto(s))` : ""}.`,
    );

    this.checkGameEnd();
  }

  /**
   * Turno do jogador que está andando na Trilha de Contagem Regressiva (regra oficial:
   * "on that player's next turn, instead of taking a normal turn...").
   */
  private processCountdownStep(player: PlayerState) {
    const { space, effect } = advanceCountdown(this.state);
    this.emit({ type: "countdownAdvanced", playerId: player.id, space });
    if (effect.kind === "attack") {
      this.pushLog(
        `${player.name} anda na Trilha de Contagem Regressiva pra casa ${space}/${COUNTDOWN_TRACK_SIZE} — ataque instantâneo do dragão (+${effect.extraCubes} cubo(s) extra)!`,
      );
      this.triggerDragonAttack(effect.extraCubes);
    } else if (effect.kind === "collapse") {
      for (const p of this.state.players) {
        if (!p.knockedOut && !p.hasLeftDungeon) this.damagePlayer(p, HEALTH_TRACK_SIZE, "countdown");
      }
      this.pushLog("A Trilha de Contagem Regressiva chegou ao fim — o dragão acordou de vez! Quem ainda estava na masmorra foi nocauteado.");
    }
    this.checkGameEnd();
  }

  /** A partida termina quando todo mundo saiu da masmorra ou foi nocauteado. */
  private checkGameEnd() {
    if (this.state.phase === "ended") return;
    const allDone = this.state.players.every((p) => p.knockedOut || p.hasLeftDungeon);
    if (!allDone) return;

    this.state.phase = "ended";
    const scores = computeFinalScores(this.state.players);
    this.state.finalScores = scores;

    const winner = pickWinner(this.state.players, scores);
    const winnerScore = winner ? scores[winner.id] : 0;
    this.pushLog(
      winner ? `A partida terminou! ${winner.name} venceu com ${winnerScore} pontos.` : "A partida terminou.",
    );
  }

  /**
   * CONFIRMADO por bug real observado em playtest: NÃO limitar este log (ao contrário do
   * log visível da sala em `ClankRoom.pushLog`, que existe só pra UI e pode ficar
   * pequeno). `ClankRoom.syncFromEngine` caminha por este array com um índice
   * (`lastEngineLogIndex`) que só sobe — se este array fizesse `shift()` ao passar de
   * um teto, os índices de tudo que já foi lido ficariam errados e, pior, uma vez que
   * `state.log.length` parasse de crescer (preso no teto), o laço de sync
   * (`while (lastEngineLogIndex < state.log.length)`) nunca mais teria nada "novo" pra
   * copiar — o log da sala (e os popups do cliente) simplesmente parava de atualizar
   * pro resto da partida, silenciosamente, assim que o motor passasse de ~30 eventos.
   * Uma partida inteira não passa de algumas centenas de linhas — sem custo real manter
   * tudo.
   */
  private pushLog(line: string) {
    this.state.log.push(line);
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
    this.pushLog(`${player.name} jogou ${card.nomePt}.`);
    this.applyEffectsOrSetChoice(player, card, card.playEffects, card.playChoices);
    this.maybeGrantTeleport(player, card);
    this.applyPlayBonuses(player, card);
    // CONFIRMADO no manual oficial: "Discard a card to draw two cards." A carta em si
    // já saiu da mão — se sobrar pelo menos 1 carta, o jogador escolhe qual
    // descartar (ver `resolveDiscardChoice`); se a mão já estiver vazia, o efeito
    // simplesmente não acontece ("If you don't have a card in your hand to discard,
    // you don't get to draw two cards").
    if (card.discardToDrawCount) {
      if (player.hand.length > 0) {
        this.setPending({
          type: "discard",
          cardId: card.id,
          cardName: card.nomePt,
          drawCount: card.discardToDrawCount,
        });
      } else {
        this.pushLog(`${player.name} não tinha carta pra descartar — efeito de ${card.nomePt} não aconteceu.`);
      }
    }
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
      this.pushLog(`${player.name} ${condition.reason} — ${card.nomePt} rendeu ${bonus.description}.`);
    }
  }

  /**
   * Compra uma carta da Dungeon Row pagando Skill. Devices são regra especial: dão o
   * efeito de "USE" na hora e vão pro descarte da MASMORRA (não entram no baralho do
   * jogador, regra oficial: "do not become part of your deck"); as demais vão pro
   * descarte do jogador normalmente.
   */
  acquireCard(playerId: string, slotIndex: number) {
    const player = this.requireCurrentPlayer(playerId);
    const cardId = this.state.dungeonRow.slots[slotIndex];
    if (!cardId) throw new Error(`Posição ${slotIndex} da Dungeon Row está vazia.`);

    const card = getCard(cardId);
    if (card.kind === "monster") throw new Error(`${card.nomePt} é um monstro — use fightMonster.`);
    this.checkRoomRequirement(player, card);
    const cost = card.skillCost ?? 0;
    if (player.resources.skill < cost) {
      throw new Error(`Skill insuficiente pra comprar ${card.nomePt} (precisa ${cost}, tem ${player.resources.skill}).`);
    }

    player.resources.skill -= cost;
    if (card.kind === "device") {
      this.state.dungeonRow.discardPile.push(cardId);
    } else {
      player.discardPile.push(cardId);
    }
    this.pushLog(`${player.name} comprou ${card.nomePt} da Dungeon Row.`);
    this.applyEffectsOrSetChoice(player, card, card.acquireEffects, card.acquireChoices);
    this.maybeGrantTeleport(player, card);
    this.refillDungeonSlot(slotIndex);
    this.passTurnIfKnockedOut(player);
  }

  /** Luta um monstro na Dungeon Row pagando Swords — vai pro descarte da masmorra, não pro baralho do jogador. */
  fightMonster(playerId: string, slotIndex: number) {
    const player = this.requireCurrentPlayer(playerId);
    const cardId = this.state.dungeonRow.slots[slotIndex];
    if (!cardId) throw new Error(`Posição ${slotIndex} da Dungeon Row está vazia.`);

    const card = getCard(cardId);
    if (card.kind !== "monster") throw new Error(`${card.nomePt} não é um monstro — use acquireCard.`);
    this.checkRoomRequirement(player, card);
    const cost = card.swordCost ?? 0;
    if (player.resources.swords < cost) {
      throw new Error(`Swords insuficientes pra vencer ${card.nomePt} (precisa ${cost}, tem ${player.resources.swords}).`);
    }

    player.resources.swords -= cost;
    this.state.dungeonRow.discardPile.push(cardId);
    this.pushLog(`${player.name} derrotou ${card.nomePt} na Dungeon Row.`);
    this.applyEffectsOrSetChoice(player, card, card.acquireEffects, card.acquireChoices);
    this.refillDungeonSlot(slotIndex);
    this.passTurnIfKnockedOut(player);
  }

  /**
   * Adquire uma carta da Reserva (pilha fixa ao lado da Dungeon Row, não embaralhada).
   * Monstros (ex: Goblin) pagam Swords e NUNCA esgotam a pilha — podem ser lutados
   * várias vezes por turno. As demais pagam Skill e consomem uma cópia da pilha; ao
   * zerar, aquela carta some da Reserva pro resto do jogo.
   */
  acquireFromReserve(playerId: string, cardId: string) {
    const player = this.requireCurrentPlayer(playerId);
    const card = getCard(cardId);
    const remaining = this.state.reserve.remaining[cardId] ?? 0;
    if (remaining <= 0) throw new Error(`${card.nomePt} esgotou na Reserva.`);
    this.checkRoomRequirement(player, card);

    if (card.kind === "monster") {
      const cost = card.swordCost ?? 0;
      if (player.resources.swords < cost) {
        throw new Error(`Swords insuficientes pra vencer ${card.nomePt} (precisa ${cost}, tem ${player.resources.swords}).`);
      }
      player.resources.swords -= cost;
      this.pushLog(`${player.name} derrotou ${card.nomePt} na Reserva.`);
      this.applyEffectsOrSetChoice(player, card, card.acquireEffects, card.acquireChoices);
      if (!RESERVE_INFINITE.has(cardId)) {
        this.state.reserve.remaining[cardId] = remaining - 1;
      }
      return;
    }

    const cost = card.skillCost ?? 0;
    if (player.resources.skill < cost) {
      throw new Error(`Skill insuficiente pra comprar ${card.nomePt} (precisa ${cost}, tem ${player.resources.skill}).`);
    }
    player.resources.skill -= cost;
    player.discardPile.push(cardId);
    this.pushLog(`${player.name} comprou ${card.nomePt} da Reserva.`);
    this.applyEffectsOrSetChoice(player, card, card.acquireEffects, card.acquireChoices);
    this.maybeGrantTeleport(player, card);
    this.state.reserve.remaining[cardId] = remaining - 1;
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
      this.pushLog(`${card.nomePt} foi revelada na Dungeon Row — efeito de chegada aplicado a todos os jogadores.`);
    }
    if (card.returnsDragonCubes) {
      const returned = returnBlackCubes(this.state.dragon, card.returnsDragonCubes);
      if (returned > 0) {
        this.pushLog(`${card.nomePt} foi revelada — ${returned} cubo(s) preto(s) volta(m) pro saco.`);
      }
    }
  }

  private refillDungeonSlot(slotIndex: number) {
    const row = this.state.dungeonRow;
    if (row.drawPile.length === 0 && row.discardPile.length > 0) {
      row.drawPile = shuffle(row.discardPile, this.rng);
      row.discardPile = [];
    }
    const newCardId = row.drawPile.shift() ?? null;
    row.slots[slotIndex] = newCardId;
    if (newCardId) {
      const card = getCard(newCardId);
      this.applyArriveEffects(card);
      if (card.triggersDragonAttack) {
        this.triggerDragonAttack();
      }
    }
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

    this.clearTurnArea(player);

    // Muta o mesmo objeto (em vez de substituí-lo no array) pra qualquer referência
    // externa ao jogador (ex: sync do Colyseus) continuar válida depois do turno.
    const { drawn, drawPile, discardPile } = drawCards(player.drawPile, player.discardPile, HAND_SIZE, this.rng);
    player.hand = drawn;
    player.drawPile = drawPile;
    player.discardPile = discardPile;

    this.advanceTurn();
  }

  /** Fim da área de jogo do turno: cartas para o descarte, recursos e travas zerados. */
  private clearTurnArea(player: PlayerState) {
    player.discardPile.push(...player.hand, ...player.playedThisTurn);
    player.hand = [];
    player.playedThisTurn = [];
    player.resources = emptyResources();
    player.bootsExhausted = false;
    player.pendingClankOffset = 0;
  }

  /**
   * Chamar ao FIM de toda ação que pode causar dano ao próprio jogador da vez. Quem foi
   * nocauteado não joga mais (regra oficial), então a vez precisa passar sozinha: sem isso
   * ele não poderia encerrar o turno e ninguém mais jogaria.
   */
  private passTurnIfKnockedOut(player: PlayerState) {
    if (this.state.phase === "ended" || !player.knockedOut || this.currentPlayer !== player) return;
    this.state.pending = null;
    this.clearTurnArea(player);
    this.pushLog(`${player.name} foi nocauteado no próprio turno — a vez passou.`);
    this.advanceTurn();
  }

  private advanceTurn() {
    const total = this.state.players.length;
    let next = this.state.currentPlayerIndex;
    for (let i = 0; i < total; i++) {
      next = (next + 1) % total;
      const candidate = this.state.players[next];
      if (candidate.id === this.state.countdownPlayerId) {
        this.processCountdownStep(candidate);
        if (this.state.phase === "ended") return;
        continue;
      }
      if (!candidate.knockedOut && !candidate.hasLeftDungeon) break;
    }
    this.state.currentPlayerIndex = next;
    this.state.turnNumber += 1;
  }
}

export { HAND_SIZE };
