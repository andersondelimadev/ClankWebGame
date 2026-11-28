/** Regras dos túneis: para onde dá para ir e quanto custa. Não move o peão nem aplica dano. */
import { BOARD } from "./board.js";
import { HEALTH_TRACK_SIZE, type PlayerState, type Tunnel } from "./types.js";

export function bootCostOf(tunnel: Tunnel): number {
  return tunnel.icon?.footprint ? 2 : 1;
}

/** Teleporte: basta a sala ser vizinha; ignora Boots, cadeado e monstro. */
export function requireAdjacentRoom(fromRoomId: string, toRoomId: string) {
  const room = BOARD.rooms[fromRoomId];
  if (!room?.tunnels.some((t) => t.to === toRoomId)) {
    throw new Error(`${toRoomId} não é adjacente a ${room?.name ?? fromRoomId}.`);
  }
}

/**
 * Andar por um túnel: valida o caminho e cobra Boots e Swords. Devolve o dano que sobrou
 * (0 se o túnel não tem monstro ou as Swords cobriram tudo). Se não puder passar, lança
 * erro sem cobrar nada.
 */
export function payTunnel(player: PlayerState, toRoomId: string): number {
  const room = BOARD.rooms[player.roomId];
  if (!room) throw new Error(`Sala atual desconhecida: ${player.roomId}`);
  const tunnel = room.tunnels.find((t) => t.to === toRoomId);
  if (!tunnel) throw new Error(`Não há túnel de ${room.name} para ${toRoomId}.`);

  if (tunnel.icon?.locked && !player.hasMasterKey) {
    throw new Error(`Esse túnel tem um cadeado — precisa da Chave-mestra do Mercado.`);
  }
  if (player.bootsExhausted) {
    throw new Error(`${player.name} está exausto de uma Caverna de Cristal — sem Boots até o próximo turno.`);
  }
  const bootCost = bootCostOf(tunnel);
  if (player.resources.boots < bootCost) {
    throw new Error(`Boots insuficientes pra mover (precisa ${bootCost}, tem ${player.resources.boots}).`);
  }

  // CONFIRMADO no manual oficial: "A tunnel with Monster icons deals that much damage
  // ... For each Sword you use, you take one less damage (but you don't have to use
  // Swords)." O dano é `monsterCost - swordsUsados`, não um flat 1 — usa o mínimo de
  // Swords necessário pra minimizar o dano (o jogo físico deixa o jogador escolher
  // quantas Swords gastar; aqui assume-se a escolha ótima por padrão).
  const monsterCost = tunnel.icon?.monsterSwordCost ?? 0;
  const swordsUsed = Math.min(player.resources.swords, monsterCost);
  const damage = monsterCost - swordsUsed;
  // CONFIRMADO no manual oficial: "You can't choose to take damage this way if it would
  // completely fill your Health Meter" — ninguém se nocauteia atravessando um túnel.
  if (damage > 0 && player.damage + damage >= HEALTH_TRACK_SIZE) {
    throw new Error(
      `Esse túnel causaria um dano que completaria a trilha de vida de ${player.name} — use mais Swords ou outro caminho.`,
    );
  }

  player.resources.boots -= bootCost;
  player.resources.swords -= swordsUsed;
  return damage;
}
