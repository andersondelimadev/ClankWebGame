import type { PendingType } from "./types.js";

interface PendingRule {
  /** Erro ao tentar resolver uma pendência que não existe. */
  missing: string;
  /** Erro ao tentar qualquer outra ação enquanto a pendência existe. */
  blocked: (playerName: string, cardName: string) => string;
}

/** Um tipo novo de pendência só compila depois de ganhar a sua regra aqui. */
export const PENDING_RULES: Record<PendingType, PendingRule> = {
  choice: {
    missing: "Não há escolha pendente.",
    blocked: (player, card) =>
      `${player} tem uma escolha pendente ("${card}") — resolva com resolveChoice antes de continuar.`,
  },
  teleport: {
    missing: "Não há teleporte pendente.",
    blocked: (player, card) =>
      `${player} tem um teleporte pendente ("${card}") — resolva com teleportTo antes de continuar.`,
  },
  pick: {
    missing: "Não há alvo a escolher.",
    blocked: (player, card) => `${player} precisa escolher um alvo ("${card}") — resolva com resolvePick antes de continuar.`,
  },
  discard: {
    missing: "Não há descarte pendente.",
    blocked: (player, card) =>
      `${player} precisa escolher uma carta pra descartar ("${card}") — resolva com resolveDiscardChoice antes de continuar.`,
  },
};
