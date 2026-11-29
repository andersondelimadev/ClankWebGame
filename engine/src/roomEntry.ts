/**
 * O que acontece ao ENTRAR numa sala, andando ou por teleporte (CONFIRMADO no manual:
 * os efeitos são "ao entrar", não "ao andar"). Cada efeito é uma função com o mesmo
 * contrato; efeito de sala novo = uma função nova na lista.
 */
import type { Rng } from "./deck.js";
import type { GameEvent } from "./events.js";
import { claimMonkeyIdol, claimSecret } from "./treasures.js";
import type { TurnState } from "./turnState.js";
import { MONKEY_IDOL_VALUE, type CardEffects, type PlayerState, type RoomDefinition, type TreasureState } from "./types.js";

export interface RoomEntry {
  state: TreasureState;
  turn: TurnState;
  player: PlayerState;
  room: RoomDefinition;
  rng: Rng;
  applyEffects: (effects: CardEffects) => void;
}

/** O que contar ao jogador. `undefined` = o efeito não se aplicou. */
type EntryOutcome = { log: string; event: GameEvent } | undefined;

const healingFountain = ({ player, room }: RoomEntry): EntryOutcome => {
  if (!room.isFountainOfHealing || player.damage <= 0) return undefined;
  player.damage -= 1;
  return {
    log: `${player.name} entrou numa Fonte de Cura: -1 dano.`,
    event: { type: "roomEffect", playerId: player.id, roomId: room.id, effect: "healingFountain" },
  };
};

const crystalCave = ({ turn, player, room }: RoomEntry): EntryOutcome => {
  if (!room.isCrystalCave || player.bootsExhausted || turn.perks.ignoreCrystalCaves) return undefined;
  player.bootsExhausted = true;
  // Guardados: uma carta jogada depois pode liberar a passagem e devolvê-los.
  turn.bootsLost += player.resources.boots;
  player.resources.boots = 0;
  return {
    log: `${player.name} entrou numa Caverna de Cristal e ficou exausto — sem mais Botas este turno.`,
    event: { type: "roomEffect", playerId: player.id, roomId: room.id, effect: "crystalCave" },
  };
};

const monkeyIdol = ({ state, player, room }: RoomEntry): EntryOutcome => {
  const name = claimMonkeyIdol(state, player, room);
  if (!name) return undefined;
  return {
    log: `${player.name} pegou o Ídolo de Macaco "${name}" (${MONKEY_IDOL_VALUE} pontos) ao entrar na sala!`,
    event: { type: "treasureObtained", playerId: player.id, roomId: room.id, treasure: { kind: "monkeyIdol", name } },
  };
};

export const secretToken = ({ state, player, room, rng, applyEffects }: RoomEntry): EntryOutcome => {
  const found = claimSecret(state, player, room, rng, applyEffects);
  if (!found) return undefined;
  const { secret, major } = found;
  return {
    log: `${player.name} encontrou um Segredo ${major ? "Maior" : "Menor"} (${secret.nomePt}): ${secret.effect}`,
    event: {
      type: "treasureObtained",
      playerId: player.id,
      roomId: room.id,
      treasure: { kind: "secret", name: secret.nomePt, major },
    },
  };
};

/** A ordem importa: é a ordem em que os efeitos acontecem e aparecem. */
export const ROOM_ENTRY_EFFECTS: ((entry: RoomEntry) => EntryOutcome)[] = [
  healingFountain,
  crystalCave,
  monkeyIdol,
  secretToken,
];
