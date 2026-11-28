/** Como se obtém uma carta: o que se paga, onde se pode e para onde ela vai. */
import { BOARD } from "./board.js";
import type { CardDefinition, CardKind, PlayerState } from "./types.js";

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
  /**
   * O texto da carta age na própria compra? Só nos Devices ("USE"). Nas demais, teleporte
   * e outros efeitos acontecem quando a carta é jogada.
   */
  mayTeleport: boolean;
}

const purchase: Acquisition = {
  resource: "skill",
  cost: (card) => card.skillCost ?? 0,
  shortfall: "Skill insuficiente pra comprar",
  verb: "comprou",
  preposition: "da",
  eventType: "cardAcquired",
  joinsDeck: true,
  mayTeleport: false,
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
  device: { ...purchase, joinsDeck: false, mayTeleport: true },
  monster: {
    resource: "swords",
    cost: (card) => card.swordCost ?? 0,
    shortfall: "Swords insuficientes pra vencer",
    verb: "derrotou",
    preposition: "na",
    eventType: "monsterDefeated",
    joinsDeck: false,
    mayTeleport: false,
  },
};

export const acquisitionOf = (card: CardDefinition): Acquisition => ACQUISITIONS[card.kind];

/**
 * Algumas cartas só podem ser adquiridas/enfrentadas numa sala com determinada flag
 * (ex: "Deep" = só nas Profundezas; Crystal Golem/Crystal Kobold = só na Caverna de
 * Cristal). CONFIRMADO no manual oficial e em fotos das cartas físicas.
 */
function checkRoomRequirement(player: PlayerState, card: CardDefinition) {
  if (!card.requiresRoomFlag) return;
  const room = BOARD.rooms[player.roomId];
  if (!room?.[card.requiresRoomFlag]) {
    throw new Error(
      `${card.nomePt} só pode ser adquirida/enfrentada numa sala do tipo "${card.requiresRoomFlag}" (você está em ${room?.name ?? player.roomId}).`,
    );
  }
}

/** Confere a sala e o recurso e cobra. Se não puder, lança erro sem cobrar nada. */
export function payForCard(player: PlayerState, card: CardDefinition) {
  checkRoomRequirement(player, card);
  const { resource, cost, shortfall } = acquisitionOf(card);
  const price = cost(card);
  if (player.resources[resource] < price) {
    throw new Error(`${shortfall} ${card.nomePt} (precisa ${price}, tem ${player.resources[resource]}).`);
  }
  player.resources[resource] -= price;
}
