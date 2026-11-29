/**
 * Uma jogada contada em uma frase, para quem acompanha os bots. Função pura: recebe os
 * eventos de um envio e devolve quem agiu, o que fez e a carta envolvida. Não lê o texto do
 * registro e não conhece React.
 */
import {
  BOARD,
  describeDragonAttack,
  getCard,
  summarizeAttack,
  type GameEvent,
  type Treasure,
} from "@clank/engine";
import { ITEM_NAMES } from "./effectRules";

export interface Narration {
  /** Ausente quando a frase é sobre a mesa toda (o ataque do dragão). */
  playerId?: string;
  text: string;
  /** A carta jogada, comprada ou vencida, quando há uma. */
  cardId?: string;
}

interface Clause {
  /** `undefined` quando o acontecimento é da mesa toda. */
  playerId?: string;
  text: string;
  cardId?: string;
}

interface Context {
  nameOf: (playerId: string) => string;
  /** O que veio logo depois, no mesmo envio. */
  following: GameEvent[];
}

type Tell = {
  [Type in GameEvent["type"]]: (event: Extract<GameEvent, { type: Type }>, context: Context) => Clause | null;
};

const cardName = (cardId: string) => getCard(cardId).nomePt;
const roomName = (roomId: string) => BOARD.rooms[roomId]?.name ?? roomId;

const TREASURE_CLAUSE: { [Kind in Treasure["kind"]]: (t: Extract<Treasure, { kind: Kind }>) => string } = {
  artifact: ({ value }) => `pegou o artefato de ${value} pontos`,
  monkeyIdol: ({ name }) => `pegou o ídolo ${name}`,
  secret: ({ name }) => `encontrou: ${name}`,
};

/** Contado de outra forma: o Clank! aparece nos selos e o fim da partida tem tela própria. */
const silent = () => null;

/** Um tipo novo de evento só compila depois de dizer como se conta. */
const TELL: Tell = {
  cardPlayed: ({ playerId, cardId }) => ({ playerId, cardId, text: `jogou ${cardName(cardId)}` }),
  cardAcquired: ({ playerId, cardId, from }) => ({
    playerId,
    cardId,
    text: `comprou ${cardName(cardId)} ${from === "reserve" ? "na Reserva" : "na Fileira da Masmorra"}`,
  }),
  monsterDefeated: ({ playerId, cardId }) => ({ playerId, cardId, text: `venceu ${cardName(cardId)}` }),
  playerMoved: ({ playerId, to, by }) => ({
    playerId,
    text: `${by === "teleport" ? "teleportou para" : "andou até"} ${roomName(to)}`,
  }),
  itemBought: ({ playerId, item }) => ({ playerId, text: `comprou ${ITEM_NAMES[item]} no Mercado` }),
  treasureObtained: ({ playerId, treasure }) => {
    const tell = TREASURE_CLAUSE[treasure.kind] as (value: Treasure) => string;
    return { playerId, text: tell(treasure) };
  },
  roomEffect: ({ playerId, effect }) => ({
    playerId,
    text: effect === "healingFountain" ? "recuperou vida" : "ficou exausto",
  }),
  // O dano do dragão é contado no resumo do próprio ataque, que cita todos os feridos.
  playerDamaged: ({ playerId, amount, source }) =>
    source === "dragon" ? null : { playerId, text: `levou ${amount} de dano` },
  playerEscaped: ({ playerId }) => ({ playerId, text: "escapou da masmorra!" }),
  playerKnockedOut: ({ playerId }) => ({ playerId, text: "foi nocauteado" }),
  cardTrashed: ({ playerId, cardId }) => ({ playerId, cardId, text: `jogou fora ${cardName(cardId)}` }),
  rowCardReplaced: ({ playerId, oldCardId }) => ({
    playerId,
    cardId: oldCardId,
    text: `trocou ${cardName(oldCardId)} na Fileira da Masmorra`,
  }),
  turnChanged: ({ playerId }) => ({ playerId, text: "começou o turno" }),
  dragonAttacked: (event, { nameOf, following }) => ({
    text: describeDragonAttack(summarizeAttack([event, ...following])!, nameOf),
  }),
  clankChanged: silent,
  countdownAdvanced: silent,
  gameEnded: silent,
};

export function narrate(events: GameEvent[], nameOf: Context["nameOf"]): Narration | null {
  const clauses = events.flatMap((event, index) => {
    const tell = TELL[event.type] as (e: GameEvent, context: Context) => Clause | null;
    return tell(event, { nameOf, following: events.slice(index + 1) }) ?? [];
  });
  // Quem agiu é o primeiro jogador citado; o que aconteceu só com outros fica de fora.
  const actor = clauses.find((clause) => clause.playerId !== undefined)?.playerId;
  if (actor === undefined) return null;
  const own = clauses.filter((clause) => clause.playerId === undefined || clause.playerId === actor);
  // Se o que vem primeiro é da mesa toda, pôr o nome de alguém na frente diria que foi ele.
  const byTable = own[0].playerId === undefined;
  if (byTable) return { text: own.filter((clause) => clause.playerId === undefined).map((c) => c.text).join(" · ") };
  return {
    playerId: actor,
    text: own.map((clause) => clause.text).join(" · "),
    cardId: own.find((clause) => clause.cardId)?.cardId,
  };
}
