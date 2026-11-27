import {
  MARKET_ITEM_COST,
  MARKET_ITEM_POINT_VALUE,
  type MarketItemId,
  type MarketState,
  type PlayerState,
} from "./types.js";

interface MarketItem {
  /** Por que este jogador não pode comprar agora; `null` se pode. */
  refusal: (player: PlayerState, market: MarketState) => string | null;
  /** Entrega o item (já pago) e devolve o fim da frase do log. */
  deliver: (player: PlayerState, market: MarketState) => string;
}

/** Item que cada jogador só pode ter um, com estoque limitado, e que vale pontos. */
function uniqueUpgrade(item: {
  owned: "hasMasterKey" | "hasBackpack";
  stock: "masterKeysRemaining" | "backpacksRemaining";
  name: string;
  soldOut: string;
}): MarketItem {
  return {
    refusal: (player, market) => {
      if (player[item.owned]) return `${player.name} já tem a ${item.name}.`;
      return market[item.stock] <= 0 ? item.soldOut : null;
    },
    deliver: (player, market) => {
      player[item.owned] = true;
      player.points += MARKET_ITEM_POINT_VALUE;
      market[item.stock] -= 1;
      return `comprou a ${item.name}.`;
    },
  };
}

/** As coroas saem da mais valiosa para a menos valiosa. */
const crown: MarketItem = {
  refusal: (_player, market) => (market.crownsAvailable.length === 0 ? "Não há mais coroas disponíveis." : null),
  deliver: (player, market) => {
    const value = market.crownsAvailable.shift()!;
    player.points += value;
    return `comprou uma coroa (${value} pontos).`;
  },
};

/** Item novo = uma entrada aqui (e no tipo `MarketItemId`). */
const MARKET_ITEMS: Record<MarketItemId, MarketItem> = {
  key: uniqueUpgrade({
    owned: "hasMasterKey",
    stock: "masterKeysRemaining",
    name: "Chave-mestra",
    soldOut: "Não há mais Chaves-mestras disponíveis.",
  }),
  backpack: uniqueUpgrade({
    owned: "hasBackpack",
    stock: "backpacksRemaining",
    name: "Mochila",
    soldOut: "Não há mais Mochilas disponíveis.",
  }),
  crown,
};

/**
 * Cobra e entrega o item. Devolve o que foi de fato comprado e a linha do log; lança erro
 * se a compra não puder acontecer.
 */
export function buyFromMarket(
  itemId: MarketItemId,
  player: PlayerState,
  market: MarketState,
): { item: MarketItemId; log: string } {
  if (player.gold < MARKET_ITEM_COST) {
    throw new Error(`Gold insuficiente pra comprar no Mercado (precisa ${MARKET_ITEM_COST}, tem ${player.gold}).`);
  }
  // Um id desconhecido (o servidor repassa o que o cliente mandar) compra uma coroa:
  // comportamento herdado, mantido nesta refatoração (ver ADR 0001, item 9).
  const bought: MarketItemId = Object.hasOwn(MARKET_ITEMS, itemId) ? itemId : "crown";
  const item = MARKET_ITEMS[bought];
  const refusal = item.refusal(player, market);
  if (refusal) throw new Error(refusal);

  player.gold -= MARKET_ITEM_COST;
  return { item: bought, log: `${player.name} ${item.deliver(player, market)}` };
}
