/** A fileira de cartas da masmorra: montagem, reposição e o que está à mostra. */
import { buildDungeonDeck, getCard } from "./cards.js";
import { shuffle, type Rng } from "./deck.js";
import type { CardDefinition } from "./types.js";

/** CONFIRMADO no manual oficial: "Shuffle the Dungeon Deck and deal six cards..." */
export const DUNGEON_ROW_SIZE = 6;

export interface DungeonRowState {
  /** `DUNGEON_ROW_SIZE` posições visíveis; null enquanto o monte de compra estiver vazio. */
  slots: (string | null)[];
  drawPile: string[];
  discardPile: string[];
}

/**
 * Monta a Dungeon Row inicial — CONFIRMADO no manual oficial: "If any of those cards
 * have the Dragon Attack symbol..., replace them with other cards until none of them
 * show the symbol, then shuffle any replaced cards back into the Dungeon Deck." Sem
 * isso, a primeira reposição do turno 1 podia disparar um ataque do dragão antes de
 * qualquer jogador ter feito Clank! algum.
 */
export function createDungeonRow(rng: Rng): DungeonRowState {
  const remaining = shuffle(buildDungeonDeck(), rng);
  const slots: (string | null)[] = [];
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
  while (slots.length < DUNGEON_ROW_SIZE) slots.push(null); // nunca deveria faltar carta, mas não trava se faltar
  return { slots, drawPile, discardPile: [] };
}

/** A carta numa posição; lança erro se a posição estiver vazia. */
export function cardInSlot(row: DungeonRowState, slotIndex: number): CardDefinition {
  // Só número inteiro: o texto "0" ou "length" também acharia algo em um array.
  const cardId = Number.isInteger(slotIndex) ? row.slots[slotIndex] : undefined;
  if (!cardId) throw new Error(`Essa posição da Fileira da Masmorra está vazia.`);
  return getCard(cardId);
}

/** Repõe uma posição (embaralhando o descarte se preciso) e devolve a carta revelada. */
export function refillSlot(row: DungeonRowState, slotIndex: number, rng: Rng): CardDefinition | undefined {
  if (row.drawPile.length === 0 && row.discardPile.length > 0) {
    row.drawPile = shuffle(row.discardPile, rng);
    row.discardPile = [];
  }
  const cardId = row.drawPile.shift() ?? null;
  row.slots[slotIndex] = cardId;
  return cardId ? getCard(cardId) : undefined;
}

/**
 * Preenche as posições vazias e devolve as cartas reveladas, na ordem. CONFIRMADO no
 * manual: acontece no fim do turno.
 */
export function refillEmptySlots(row: DungeonRowState, rng: Rng): CardDefinition[] {
  return row.slots.flatMap((cardId, slot) => (cardId ? [] : (refillSlot(row, slot, rng) ?? [])));
}

/**
 * PERIGO (Danger) — CONFIRMADO no manual oficial: cada carta com esse marcador
 * presente na Dungeon Row soma +1 cubo extra em TODO ataque do dragão, enquanto
 * ficar lá sem ser adquirida/vencida. Reserva não conta (regra é só "in the Dungeon Row").
 */
export function countDangerCards(row: DungeonRowState): number {
  return row.slots.filter((id) => id && getCard(id).isDanger).length;
}
