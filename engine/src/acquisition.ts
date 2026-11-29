/** Como se obtém uma carta: o que se paga, onde se pode e para onde ela vai. */
import { BOARD } from "./board.js";
import type { CardDefinition, CardKind, PlayerState, RoomFlag } from "./types.js";

/** Como cada exigência de sala aparece para a pessoa. */
const ROOM_REQUIREMENTS: Record<RoomFlag, string> = {
  isDepths: "nas Profundezas",
  isCrystalCave: "numa Caverna de Cristal",
};

export interface Acquisition {
  /** Recurso usado para pagar. */
  resource: "skill" | "swords";
  cost: (card: CardDefinition) => number;
  /** Erro quando o recurso não basta (sem os números). */
  shortfall: string;
  /** Como a obtenção aparece no log: "<jogador> <verb> <carta> <preposition> <origem>." */
  verb: string;
  preposition: "da" | "na";
  eventType: "cardAcquired" | "monsterDefeated";
  /** Entra no baralho do jogador? Senão vai para o descarte da masmorra. */
  joinsDeck: boolean;
}

const purchase: Acquisition = {
  resource: "skill",
  cost: (card) => card.skillCost ?? 0,
  shortfall: "Habilidade insuficiente pra comprar",
  verb: "comprou",
  preposition: "da",
  eventType: "cardAcquired",
  joinsDeck: true,
};

/**
 * Uma regra por tipo de carta: tipo novo não compila sem a sua. Devices são regra
 * especial: dão o efeito de "USE" na hora e não entram no baralho do jogador (regra
 * oficial: "do not become part of your deck").
 */
const ACQUISITIONS: Record<CardKind, Acquisition> = {
  starting: purchase,
  dungeon: purchase,
  item: purchase,
  device: { ...purchase, joinsDeck: false },
  monster: {
    resource: "swords",
    cost: (card) => card.swordCost ?? 0,
    shortfall: "Espadas insuficientes pra vencer",
    verb: "derrotou",
    preposition: "na",
    eventType: "monsterDefeated",
    joinsDeck: false,
  },
};

export const acquisitionOf = (card: CardDefinition): Acquisition => ACQUISITIONS[card.kind];

/** O preço de uma carta agora: o desconto do turno vale só para Gemas. */
export function priceOf(card: CardDefinition, gemDiscount = 0): number {
  const price = acquisitionOf(card).cost(card);
  return card.isGem ? Math.max(0, price - gemDiscount) : price;
}

/** O jogador está numa sala que permite adquirir ou enfrentar a carta? */
export function meetsRoomRequirement(player: PlayerState, card: CardDefinition): boolean {
  return !card.requiresRoomFlag || Boolean(BOARD.rooms[player.roomId]?.[card.requiresRoomFlag]);
}

/**
 * Algumas cartas só podem ser adquiridas/enfrentadas numa sala com determinada flag
 * (ex: "Deep" = só nas Profundezas; Crystal Golem/Crystal Kobold = só na Caverna de
 * Cristal). CONFIRMADO no manual oficial e em fotos das cartas físicas.
 */
function checkRoomRequirement(player: PlayerState, card: CardDefinition) {
  if (!meetsRoomRequirement(player, card)) {
    const room = BOARD.rooms[player.roomId];
    throw new Error(
      `${card.nomePt} só pode ser adquirida ou enfrentada ${ROOM_REQUIREMENTS[card.requiresRoomFlag!]} (você está em ${room?.name ?? "?"}).`,
    );
  }
}

/** Confere a sala e o recurso e cobra. Se não puder, lança erro sem cobrar nada. */
export function payForCard(player: PlayerState, card: CardDefinition, gemDiscount = 0) {
  checkRoomRequirement(player, card);
  const { resource, shortfall } = acquisitionOf(card);
  const price = priceOf(card, gemDiscount);
  if (player.resources[resource] < price) {
    throw new Error(`${shortfall} ${card.nomePt} (precisa ${price}, tem ${player.resources[resource]}).`);
  }
  player.resources[resource] -= price;
}
