/**
 * O resumo de um ataque do dragão, a partir dos eventos. O registro da partida e a tela usam
 * o mesmo texto, para contarem a mesma história.
 */
import type { GameEvent } from "./events.js";

export interface DragonReport {
  /** Cubos sorteados. */
  drawn: number;
  /** Quantos eram do dragão (pretos). */
  black: number;
  /** Quem se feriu, uma vez cada, na ordem em que foi atingido. */
  victims: { playerId: string; damage: number; knockedOut: boolean }[];
}

/** Resume o ataque que começa no primeiro evento; `null` se ele não for um ataque. */
export function summarizeAttack(events: GameEvent[]): DragonReport | null {
  const [attack, ...following] = events;
  if (attack?.type !== "dragonAttacked") return null;

  const victims = new Map<string, DragonReport["victims"][number]>();
  for (const event of following) {
    if (event.type === "dragonAttacked") break;
    if (event.type === "playerDamaged" && event.source === "dragon") {
      const victim = victims.get(event.playerId) ?? { playerId: event.playerId, damage: 0, knockedOut: false };
      victim.damage += event.amount;
      victims.set(event.playerId, victim);
    }
    if (event.type === "playerKnockedOut") {
      const victim = victims.get(event.playerId);
      if (victim) victim.knockedOut = true;
    }
  }
  const black = attack.cubes.filter((owner) => owner === null).length;
  return { drawn: attack.cubes.length, black, victims: [...victims.values()] };
}

export function describeDragonAttack({ drawn, black, victims }: DragonReport, nameOf: (playerId: string) => string) {
  const cubes = drawn === 1 ? "1 cubo sorteado" : `${drawn} cubos sorteados`;
  const fromDragon = black > 0 ? ` (${black} do dragão)` : "";
  const hurt = victims
    .map(({ playerId, damage, knockedOut }) => `${nameOf(playerId)} ${damage}${knockedOut ? " (nocaute)" : ""}`)
    .join(", ");
  return `O dragão atacou! ${cubes}${fromDragon}. ${hurt ? `Sofreram dano: ${hurt}.` : "Ninguém sofreu dano."}`;
}
