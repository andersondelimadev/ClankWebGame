/** Regras dos túneis: para onde dá para ir e quanto custa. Não move o peão nem aplica dano. */
import { BOARD } from "./board.js";
import { HEALTH_TRACK_SIZE, type PlayerState, type Tunnel } from "./types.js";

export function bootCostOf(tunnel: Tunnel): number {
  return tunnel.icon?.footprint ? 2 : 1;
}

/**
 * Salas ligadas a esta por um túnel, em qualquer sentido — CONFIRMADO no manual: o
 * teleporte "can even use locked or one-way passages".
 */
export function adjacentRoomIds(roomId: string): string[] {
  const leaving = BOARD.rooms[roomId]?.tunnels.map((t) => t.to) ?? [];
  const arriving = Object.values(BOARD.rooms)
    .filter((room) => room.tunnels.some((t) => t.to === roomId))
    .map((room) => room.id);
  return [...new Set([...leaving, ...arriving])];
}

/** Teleporte: basta a sala ser vizinha; ignora Boots, cadeado, monstro e mão única. */
export function requireAdjacentRoom(fromRoomId: string, toRoomId: string) {
  if (!adjacentRoomIds(fromRoomId).includes(toRoomId)) {
    throw new Error(`${BOARD.rooms[toRoomId]?.name ?? "Essa sala"} não é adjacente a ${BOARD.rooms[fromRoomId]?.name ?? "?"}.`);
  }
}

/**
 * Andar por um túnel: valida o caminho e cobra Boots e Swords. Devolve o dano que sobrou
 * (0 se o túnel não tem monstro ou as Swords cobriram tudo). Se não puder passar, lança
 * erro sem cobrar nada.
 */
export function payTunnel(player: PlayerState, toRoomId: string, ignoreMonsters = false): number {
  const room = BOARD.rooms[player.roomId];
  if (!room) throw new Error(`Sala atual desconhecida: ${player.roomId}`);
  const tunnel = room.tunnels.find((t) => t.to === toRoomId);
  if (!tunnel) throw new Error(`Não há túnel de ${room.name} para ${BOARD.rooms[toRoomId]?.name ?? "essa sala"}.`);

  if (tunnel.icon?.locked && !player.hasMasterKey) {
    throw new Error(`Esse túnel tem um cadeado — precisa da Chave-mestra do Mercado.`);
  }
  if (player.bootsExhausted) {
    throw new Error(`${player.name} está exausto de uma Caverna de Cristal — sem Botas até o próximo turno.`);
  }
  const bootCost = bootCostOf(tunnel);
  if (player.resources.boots < bootCost) {
    throw new Error(`Botas insuficientes pra mover (precisa ${bootCost}, tem ${player.resources.boots}).`);
  }

  // CONFIRMADO no manual oficial: "A tunnel with Monster icons deals that much damage
  // ... For each Sword you use, you take one less damage (but you don't have to use
  // Swords)." O dano é `monsterCost - swordsUsados`, não um flat 1 — usa o mínimo de
  // Swords necessário pra minimizar o dano (o jogo físico deixa o jogador escolher
  // quantas Swords gastar; aqui assume-se a escolha ótima por padrão).
  const monsterCost = ignoreMonsters ? 0 : (tunnel.icon?.monsterSwordCost ?? 0);
  const swordsUsed = Math.min(player.resources.swords, monsterCost);
  const damage = monsterCost - swordsUsed;
  // CONFIRMADO no manual oficial: "You can't choose to take damage this way if it would
  // completely fill your Health Meter" — ninguém se nocauteia atravessando um túnel.
  if (damage > 0 && player.damage + damage >= HEALTH_TRACK_SIZE) {
    throw new Error(
      `Esse túnel causaria um dano que completaria a trilha de vida de ${player.name} — use mais Espadas ou outro caminho.`,
    );
  }

  player.resources.boots -= bootCost;
  player.resources.swords -= swordsUsed;
  return damage;
}
