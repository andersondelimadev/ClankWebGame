/**
 * Tokens que ficam nas salas (Artefatos, Ídolos de Macaco e Segredos): quem ainda está
 * disponível, quem pode pegar e o que o jogador ganha.
 *
 * Regra do manual para qualquer token de sala: só 1 por entrada; para pegar outro é
 * preciso sair e reentrar.
 */
import { MAJOR_SECRETS_REFERENCE, MINOR_SECRETS_REFERENCE } from "./cards.js";
import type { Rng } from "./deck.js";
import { advanceRage } from "./dragon.js";
import {
  MONKEY_IDOL_VALUE,
  type CardEffects,
  type PlayerState,
  type RoomDefinition,
  type SecretDefinition,
  type TreasureState,
} from "./types.js";

/**
 * Pega o Artefato da sala. Avança a Trilha de Fúria em exatamente 1 casa — CONFIRMADO no
 * manual oficial ("advance the Dragon marker **one space** along the Rage Track"),
 * independente do valor do artefato.
 *
 * Limite de carga: normalmente só dá pra carregar 1 Artefato por vez (2 com a Mochila) —
 * regra oficial. Os pontos são somados na hora (não modelo "largar" um artefato se for
 * nocauteado, isso não é uma regra confirmada); o limite só trava pegar um artefato A
 * MAIS enquanto já estiver no teto.
 */
export function claimArtifact(state: TreasureState, player: PlayerState, room: RoomDefinition | undefined): number {
  if (!room?.artifactValue) throw new Error(`${room?.name ?? player.roomId} não tem artefato.`);
  if (state.claimedArtifacts[room.id]) throw new Error(`O artefato de ${room.name} já foi pego.`);

  const limit = player.hasBackpack ? 2 : 1;
  if (player.artifactsCarried >= limit) {
    throw new Error(
      `${player.name} já está carregando o máximo de artefatos (${limit})` +
        (player.hasBackpack ? "." : " — compre a Mochila no Mercado pra carregar 2."),
    );
  }

  state.claimedArtifacts[room.id] = true;
  player.points += room.artifactValue;
  player.artifactPoints += room.artifactValue;
  player.artifactsCarried += 1;
  advanceRage(state.dragon);
  return room.artifactValue;
}

/**
 * Ídolo de Macaco — CONFIRMADO pelo usuário via playtest do jogo físico (2026-07-28):
 * é automático ao entrar na sala (não uma ação manual separada). Devolve o nome do ídolo
 * pego, se houver.
 */
export function claimMonkeyIdol(state: TreasureState, player: PlayerState, room: RoomDefinition): string | undefined {
  const available = (room.monkeyIdolNames ?? []).find((name) => !state.claimedMonkeyIdols[name]);
  if (!available) return undefined;
  state.claimedMonkeyIdols[available] = true;
  player.monkeyIdolsHeld.push(available);
  player.points += MONKEY_IDOL_VALUE;
  return available;
}

const secretsIn = (room: RoomDefinition) => (room.majorSecret ? 1 : (room.minorSecrets ?? 0));

/** A sala ainda tem um Segredo para pegar? */
export function hasSecretLeft(state: TreasureState, room: RoomDefinition): boolean {
  return (state.claimedSecrets[room.id] ?? 0) < secretsIn(room);
}

/**
 * Segredo (Maior ou Menor): `room.majorSecret`/`room.minorSecrets` definem quantos a sala
 * tem; `claimedSecrets[room.id]` conta quantos já saíram dali. Sorteia do pool certo e
 * aplica o efeito na hora — ver `SecretDefinition` pro porquê dos efeitos "guarda até
 * usar" terem sido simplificados pra imediato.
 */
export function claimSecret(
  state: TreasureState,
  player: PlayerState,
  room: RoomDefinition,
  rng: Rng,
  applyEffects: (effects: CardEffects) => void,
): { secret: SecretDefinition; major: boolean } | undefined {
  const major = Boolean(room.majorSecret);
  if (!hasSecretLeft(state, room)) return undefined;
  state.claimedSecrets[room.id] = (state.claimedSecrets[room.id] ?? 0) + 1;

  const pool = major ? MAJOR_SECRETS_REFERENCE : MINOR_SECRETS_REFERENCE;
  const secret = pool[Math.floor(rng() * pool.length)];
  if (secret.cardEffects) applyEffects(secret.cardEffects);
  if (secret.points) {
    player.points += secret.points;
    player.secretsHeld.push(secret.name);
  }
  if (secret.advancesRageTrack) advanceRage(state.dragon);
  return { secret, major };
}
