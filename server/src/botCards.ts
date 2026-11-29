/** O que o bot compra ou enfrenta: quanto cada carta vale para o perfil dele. */
import { getCard, meetsRoomRequirement, priceOf, type CardDefinition, type GameEngine } from "@clank/engine";
import type { BotProfile } from "./botProfiles.js";

export type Currency = "skill" | "swords";

/** Cartas mais caras costumam ter o que a conta abaixo não vê (texto, efeitos especiais). */
const COST_WEIGHT = 0.3;

export function cardWorth(card: CardDefinition, { card: weight }: BotProfile): number {
  // Um monstro dá a recompensa ao ser vencido; as demais cartas, cada vez que são jogadas.
  const effects = card.kind === "monster" ? card.acquireEffects : card.playEffects;
  const { skill = 0, swords = 0, boots = 0, gold = 0, drawCards = 0, clank = 0 } = effects ?? {};
  return (
    (card.points ?? 0) * weight.points +
    skill * weight.skill +
    swords * weight.swords +
    boots * weight.boots +
    gold * weight.gold +
    drawCards * weight.draw -
    clank * weight.clank +
    (card.skillCost ?? card.swordCost ?? 0) * COST_WEIGHT
  );
}

export interface Offer {
  worth: number;
  take: () => void;
}

/**
 * O que dá para pagar agora com esta moeda, na fileira e na Reserva, da melhor para a pior.
 * Cartas que o perfil não quer (valor zero ou menos) ficam de fora.
 */
export function offers(engine: GameEngine, botId: string, currency: Currency, profile: BotProfile): Offer[] {
  const me = engine.state.players.find((p) => p.id === botId)!;
  const { gemDiscount } = engine.state.turn.perks;
  const wants = (card: CardDefinition) =>
    (card.kind === "monster") === (currency === "swords") &&
    meetsRoomRequirement(me, card) &&
    priceOf(card, gemDiscount) <= me.resources[currency];
  const offer = (cardId: string, take: () => void): Offer[] => {
    const card = getCard(cardId);
    return wants(card) ? [{ worth: cardWorth(card, profile), take }] : [];
  };

  const inRow = engine.state.dungeonRow.slots.flatMap((cardId, slot) => {
    if (!cardId) return [];
    const monster = getCard(cardId).kind === "monster";
    return offer(cardId, () => (monster ? engine.fightMonster(botId, slot) : engine.acquireCard(botId, slot)));
  });
  const inReserve = Object.entries(engine.state.reserve.remaining).flatMap(([cardId, left]) =>
    left > 0 ? offer(cardId, () => engine.acquireFromReserve(botId, cardId)) : [],
  );
  return [...inRow, ...inReserve].filter(({ worth }) => worth > 0).sort((a, b) => b.worth - a.worth);
}
