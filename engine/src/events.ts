/**
 * Eventos do jogo: o que ACONTECEU, em dados. A interface usa para animar e avisar, sem
 * precisar interpretar o texto do log (ver docs/visual/PLANO-VISUAL.md). O motor não
 * conhece quem consome.
 */
import type { MarketItemId } from "./types.js";

export type DamageSource = "dragon" | "tunnel" | "countdown";

export type Treasure =
  | { kind: "artifact"; value: number }
  | { kind: "monkeyIdol"; name: string }
  | { kind: "secret"; name: string; major: boolean };

/** De onde uma carta foi obtida. */
export type CardSource = "dungeonRow" | "reserve";

export type GameEvent =
  | { type: "cardPlayed"; playerId: string; cardId: string }
  | { type: "cardAcquired"; playerId: string; cardId: string; from: CardSource }
  | { type: "monsterDefeated"; playerId: string; cardId: string; from: CardSource }
  /** Só quando o Clank! de fato muda (ganho ou remoção); o do ataque está em `dragonAttacked`. */
  | { type: "clankChanged"; playerId: string; delta: number }
  | { type: "itemBought"; playerId: string; item: MarketItemId }
  | { type: "playerMoved"; playerId: string; from: string; to: string; by: "tunnel" | "teleport" }
  | { type: "roomEffect"; playerId: string; roomId: string; effect: "healingFountain" | "crystalCave" }
  | { type: "treasureObtained"; playerId: string; roomId: string; treasure: Treasure }
  | { type: "playerEscaped"; playerId: string }
  /** Uma carta saiu do baralho do jogador ("trash"). */
  | { type: "cardTrashed"; playerId: string; cardId: string }
  /** Uma carta da fileira foi trocada por outra; `null` se o monte acabou. */
  | { type: "rowCardReplaced"; playerId: string; oldCardId: string; newCardId: string | null }
  | {
      type: "dragonAttacked";
      /** Dono de cada cubo, na ordem do sorteio; `null` = cubo preto. */
      cubes: (string | null)[];
    }
  | { type: "playerDamaged"; playerId: string; amount: number; source: DamageSource }
  | { type: "playerKnockedOut"; playerId: string }
  | { type: "countdownAdvanced"; playerId: string; space: number }
  | { type: "turnChanged"; playerId: string; turnNumber: number }
  | { type: "gameEnded"; winnerId: string | null; scores: Record<string, number> };
