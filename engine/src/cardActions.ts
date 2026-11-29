/**
 * O vocabulário do texto das cartas, em dados. Cada carta declara o que manda fazer; quem
 * executa é `actions.ts`. Um verbo novo é um membro novo de `CardAction` (e o compilador
 * exige a sua execução).
 */
import type { CardEffects } from "./types.js";

export type ChoiceIcon =
  | "skill"
  | "swords"
  | "boots"
  | "gold"
  | "clank"
  | "heal"
  | "drawCards"
  | "dragon"
  | "trash"
  | "tome"
  | "teleport"
  | "secret";

/** Uma opção de um efeito "X -OU- Y" (ex: Shrine "USE: $1 -OU- cura 1"). */
export interface ChoiceOption {
  /** Para o cliente desenhar a opção. */
  icon: ChoiceIcon;
  /** Número ao lado do ícone; ausente quando a opção não é uma quantidade. */
  amount?: number;
  /** Texto curto da opção (ex: "Cura 1"). */
  label: string;
  actions: CardAction[];
  /** Por que não dá para escolher agora; preenchido quando a decisão é criada. */
  unavailable?: string;
}

/** Regras que mudam até o fim do turno. */
export interface TurnPerks {
  /** Túneis com monstro não causam dano nem gastam Swords. */
  ignoreTunnelMonsters: boolean;
  /** Entrar numa Caverna de Cristal não deixa exausto. */
  ignoreCrystalCaves: boolean;
  /** Skill a menos no preço das Gemas. */
  gemDiscount: number;
  /** Gold a mais cada vez que se ganha Gold. */
  extraGold: number;
  /** Skill por cubo de Clank! feito. */
  skillPerClank: number;
}

export type CardAction =
  /** Ganha ou perde recursos. */
  | { do: "gain"; effects: CardEffects }
  /** O jogador escolhe uma das opções. */
  | { do: "choose"; options: ChoiceOption[] }
  /** O jogador escolhe uma sala vizinha e vai para ela sem pagar o túnel. */
  | { do: "teleport" }
  /** O jogador descarta uma carta da mão; só então acontece o resto. */
  | { do: "discard"; prompt: string; then: CardAction[] }
  /** Os outros jogadores que ainda estão na masmorra recebem isto. */
  | { do: "affectOthers"; effects: CardEffects }
  | { do: "dragonAttack" }
  /** O jogador escolhe uma carta da área de jogo ou do descarte, que sai do baralho. */
  | { do: "trash" }
  /** No fim do turno, uma carta destas na área de jogo ou no descarte sai do baralho. */
  | { do: "trashAtTurnEnd"; cardId: string }
  /** Gasta Gold para pegar cartas da Reserva. */
  | { do: "buyFromReserve"; cardId: string; count: number; gold: number }
  /** O jogador troca uma carta da fileira por outra do monte, sem ataque do dragão. */
  | { do: "replaceInRow" }
  /** O jogador pega um Segredo de uma sala vizinha, sem sair do lugar. */
  | { do: "takeAdjacentSecret" }
  /** Vale até o fim do turno. */
  | { do: "perk"; perks: Partial<TurnPerks> };

export type ActionName = CardAction["do"];

/** Uma ação esperando a vez, e a carta que a pediu. */
export interface QueuedAction {
  cardId: string;
  action: CardAction;
}

/** Uma coisa que o jogador pode apontar quando uma carta pede uma escolha de alvo. */
export type PickTarget =
  | { kind: "ownCard"; zone: "playedThisTurn" | "discardPile"; cardId: string }
  | { kind: "rowSlot"; slot: number; cardId: string }
  | { kind: "room"; roomId: string };
