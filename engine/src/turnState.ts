/**
 * O que vale só durante o turno atual. O manual manda aplicar o que depende do que se fez no
 * turno "em qualquer ordem", por isso o turno lembra o que já aconteceu.
 */
import type { TurnPerks } from "./cardActions.js";
import type { CardEffects, PlayerState } from "./types.js";

export interface TurnState {
  perks: TurnPerks;
  /** Bônus de cartas jogadas cuja condição ainda não valeu. */
  waitingBonuses: { cardId: string; index: number }[];
  /** Cartas que saem do baralho quando o turno terminar. */
  trashAtEnd: string[];
  /** Quantas vezes se ganhou Gold neste turno. */
  goldGains: number;
  /** Cubos de Clank! feitos neste turno. */
  clankMade: number;
  /** Boots perdidos ao entrar numa Caverna de Cristal. */
  bootsLost: number;
}

export function createTurnState(): TurnState {
  return {
    perks: { ignoreTunnelMonsters: false, ignoreCrystalCaves: false, gemDiscount: 0, extraGold: 0, skillPerClank: 0 },
    waitingBonuses: [],
    trashAtEnd: [],
    goldGains: 0,
    clankMade: 0,
    bootsLost: 0,
  };
}

type Grants = {
  [Name in keyof TurnPerks]: (turn: TurnState, player: PlayerState, value: TurnPerks[Name]) => void;
};

/** Como cada regra passa a valer, inclusive sobre o que já aconteceu no turno. */
const GRANTS: Grants = {
  ignoreTunnelMonsters: (turn, _player, value) => void (turn.perks.ignoreTunnelMonsters ||= value),
  ignoreCrystalCaves: (turn, player, value) => {
    turn.perks.ignoreCrystalCaves ||= value;
    if (!value) return;
    player.bootsExhausted = false;
    player.resources.boots += turn.bootsLost;
    turn.bootsLost = 0;
  },
  gemDiscount: (turn, _player, value) => void (turn.perks.gemDiscount += value),
  extraGold: (turn, player, value) => {
    turn.perks.extraGold += value;
    player.gold += value * turn.goldGains;
  },
  skillPerClank: (turn, player, value) => {
    turn.perks.skillPerClank += value;
    player.resources.skill += value * turn.clankMade;
  },
};

export function grantPerks(turn: TurnState, player: PlayerState, perks: Partial<TurnPerks>) {
  for (const name of Object.keys(perks) as (keyof TurnPerks)[]) {
    const grant = GRANTS[name] as (t: TurnState, p: PlayerState, v: TurnPerks[keyof TurnPerks]) => void;
    grant(turn, player, perks[name]!);
  }
}

/** Anota o que o jogador da vez ganhou e acrescenta o que as regras do turno dão por isso. */
export function recordGains(turn: TurnState, player: PlayerState, effects: CardEffects, clankChange: number) {
  if ((effects.gold ?? 0) > 0) {
    turn.goldGains += 1;
    player.gold += turn.perks.extraGold;
  }
  if (clankChange > 0) {
    turn.clankMade += clankChange;
    player.resources.skill += clankChange * turn.perks.skillPerClank;
  }
}
