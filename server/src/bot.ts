/**
 * IA bem simples só pra dar um oponente pra testar sozinho — não é estratégica de verdade.
 * O turno segue o `TURN_PLAN`; escolhas e descartes recebem a primeira alternativa, e o
 * caminho vem de `botRoute.ts`. O bot não aplica regras: tenta a jogada e, se o motor
 * recusar, segue em frente.
 *
 * Os passos são geradores: param (`yield`) depois de cada jogada aceita. Assim o bot diz
 * O QUE fazer, e quem consome decide QUANDO pedir a próxima jogada.
 */
import {
  BOARD,
  getCard,
  meetsRoomRequirement,
  priceOf,
  type CardDefinition,
  type GameEngine,
  type PendingOf,
  type PendingType,
  type PickTarget,
  type PlayerState,
} from "@clank/engine";
import { nextStepToGoal } from "./botRoute.js";

/** O que cada passo enxerga. */
interface BotTurn {
  engine: GameEngine;
  botId: string;
  /** Consulta o motor a cada uso: ele é a fonte da verdade. */
  me: () => PlayerState;
}

/** Uma sequência de jogadas: cada `next()` faz no máximo uma. */
export type BotMoves = Generator<void, void>;
/** Um pedaço do turno que informa, no fim, se conseguiu o que queria. */
type Trial = Generator<void, boolean>;
type Step = (turn: BotTurn) => BotMoves;

/** Tenta uma jogada e diz se o motor aceitou. Só pausa quando algo de fato aconteceu. */
function* attempt(action: () => void): Trial {
  try {
    action();
  } catch {
    return false;
  }
  yield;
  return true;
}

/** Cartas iniciais fracas, na ordem em que o bot prefere jogar fora. */
const WEAK_CARDS = ["stumble", "sidestep", "burgle"];

/** Quanto menor, mais o bot quer o alvo. */
const TARGET_RANK: { [Kind in PickTarget["kind"]]: (target: Extract<PickTarget, { kind: Kind }>) => number } = {
  ownCard: ({ cardId }) => (WEAK_CARDS.includes(cardId) ? WEAK_CARDS.indexOf(cardId) : WEAK_CARDS.length),
  // Trocar um monstro costuma trazer algo que dá para comprar.
  rowSlot: ({ cardId }) => (getCard(cardId).kind === "monster" ? 0 : 1),
  room: () => 0,
};

function favouriteTarget(targets: PickTarget[]): number {
  const ranks = targets.map((target) => (TARGET_RANK[target.kind] as (t: PickTarget) => number)(target));
  return ranks.indexOf(Math.min(...ranks));
}

/** Como o bot responde cada tipo de decisão. Devolve se conseguiu responder. */
const PENDING_ANSWERS: Record<PendingType, (turn: BotTurn) => Trial> = {
  choice: function* ({ engine, botId }) {
    // A última opção disponível: nas cartas, é a que costuma render mais que Moedas.
    const { options } = engine.state.pending as PendingOf<"choice">;
    const last = Math.max(...options.map((option, i) => (option.unavailable ? -1 : i)));
    return yield* attempt(() => engine.resolveChoice(botId, last));
  },
  pick: function* ({ engine, botId }) {
    const { targets } = engine.state.pending as PendingOf<"pick">;
    return yield* attempt(() => engine.resolvePick(botId, favouriteTarget(targets)));
  },
  discard: function* ({ engine, botId, me }) {
    const cardId = me().hand[0];
    return cardId !== undefined && (yield* attempt(() => engine.resolveDiscardChoice(botId, cardId)));
  },
  teleport: function* ({ engine, botId, me }) {
    // O teleporte é obrigatório: sem objetivo à vista, vai para a primeira sala vizinha.
    const target = nextStepToGoal(engine.state, me()) ?? BOARD.rooms[me().roomId]?.tunnels[0]?.to;
    return target !== undefined && (yield* attempt(() => engine.teleportTo(botId, target)));
  },
};

/** O limite protege contra decisões que gerem outras sem parar. */
const answerPending: Step = function* (turn) {
  for (let guard = 0; guard < 10; guard++) {
    const { pending } = turn.engine.state;
    if (!pending || !(yield* PENDING_ANSWERS[pending.type](turn))) return;
  }
};

const playHand: Step = function* (turn) {
  for (const cardId of [...turn.me().hand]) {
    // Se falhar, `playLeftovers` tenta de novo no fim do turno.
    yield* attempt(() => turn.engine.playCard(turn.botId, cardId));
    yield* answerPending(turn);
  }
};

/** Um jeito de gastar recurso em cartas: o que muda entre comprar e lutar. */
interface Spending {
  resource: "skill" | "swords";
  wants: (card: CardDefinition) => boolean;
  takeFromRow: (turn: BotTurn, slotIndex: number) => void;
}

const BUYING: Spending = {
  resource: "skill",
  wants: (card) => card.kind !== "monster",
  takeFromRow: ({ engine, botId }, slotIndex) => engine.acquireCard(botId, slotIndex),
};

const FIGHTING: Spending = {
  resource: "swords",
  wants: (card) => card.kind === "monster",
  takeFromRow: ({ engine, botId }, slotIndex) => engine.fightMonster(botId, slotIndex),
};

/** O preço de agora, com os descontos do turno. */
const costNow = (turn: BotTurn, cardId: string) => priceOf(getCard(cardId), turn.engine.state.turn.perks.gemDiscount);

function affordable(turn: BotTurn, spending: Spending, cardId: string): boolean {
  const card = getCard(cardId);
  return (
    spending.wants(card) &&
    meetsRoomRequirement(turn.me(), card) &&
    costNow(turn, cardId) <= turn.me().resources[spending.resource]
  );
}

/** Posição da carta mais barata da fileira que dá para pagar, ou -1. */
function cheapestSlot(turn: BotTurn, spending: Spending): number {
  let best = -1;
  let bestCost = Infinity;
  turn.engine.state.dungeonRow.slots.forEach((cardId, index) => {
    if (!cardId || !affordable(turn, spending, cardId)) return;
    const cost = costNow(turn, cardId);
    if (cost < bestCost) {
      best = index;
      bestCost = cost;
    }
  });
  return best;
}

/** Pega a primeira carta da Reserva que der. */
function* takeFromReserve(turn: BotTurn, spending: Spending): Trial {
  for (const [cardId, count] of Object.entries(turn.engine.state.reserve.remaining)) {
    if (count <= 0 || !affordable(turn, spending, cardId)) continue;
    if (yield* attempt(() => turn.engine.acquireFromReserve(turn.botId, cardId))) return true;
  }
  return false;
}

/** Gasta repetidamente na opção mais barata: primeiro a fileira, depois a Reserva. */
const spend = (spending: Spending): Step =>
  function* (turn) {
    for (let guard = 0; guard < 20; guard++) {
      if (turn.me().resources[spending.resource] <= 0) return;
      const slot = cheapestSlot(turn, spending);
      const took =
        (slot !== -1 && (yield* attempt(() => spending.takeFromRow(turn, slot)))) ||
        (yield* takeFromReserve(turn, spending));
      yield* answerPending(turn);
      if (!took) return;
    }
  };

/** Ídolo de Macaco não precisa de passo: o motor o entrega ao entrar na sala. */
const takeArtifact: Step = function* ({ engine, botId }) {
  yield* attempt(() => engine.takeArtifact(botId));
};

/** Anda em direção ao objetivo, pegando o artefato assim que chega até ele. */
const walk: Step = function* (turn) {
  for (let guard = 0; guard < 10; guard++) {
    const roomId = nextStepToGoal(turn.engine.state, turn.me());
    // O motor recusa quando faltam Boots; o bot então espera o próximo turno.
    if (!roomId || !(yield* attempt(() => turn.engine.movePlayer(turn.botId, roomId)))) return;
    yield* answerPending(turn);
    yield* takeArtifact(turn);
  }
};

const leaveWithArtifact: Step = function* ({ engine, botId, me }) {
  const { roomId, artifactsCarried } = me();
  if (BOARD.rooms[roomId]?.isEntrance && artifactsCarried > 0) yield* attempt(() => engine.leaveDungeon(botId));
};

/**
 * CONFIRMADO no manual oficial: a mão inteira precisa ser jogada antes de terminar o turno.
 * Se alguma carta ficou para trás, tenta de novo — sem isso o bot travaria no próprio turno.
 */
const playLeftovers: Step = function* (turn) {
  // Responde antes de olhar a mão: a última carta jogada pode ter deixado uma decisão, e a
  // resposta a ela pode comprar cartas novas.
  for (let guard = 0; guard < 40; guard++) {
    yield* answerPending(turn);
    const cardId = turn.me().hand[0];
    if (!cardId || !(yield* attempt(() => turn.engine.playCard(turn.botId, cardId)))) return;
  }
};

/** A ordem do turno. Um comportamento novo entra como um passo a mais. */
const TURN_PLAN: Step[] = [
  answerPending,
  playHand,
  spend(BUYING),
  spend(FIGHTING),
  takeArtifact,
  walk,
  leaveWithArtifact,
  playLeftovers,
];

/** As jogadas de um turno inteiro, terminando com a passagem da vez. */
export function* botTurn(engine: GameEngine, botId: string): BotMoves {
  const turn: BotTurn = { engine, botId, me: () => engine.state.players.find((p) => p.id === botId)! };
  try {
    for (const step of TURN_PLAN) {
      yield* step(turn);
      // Qualquer ação pode deixar uma decisão (ex: o bônus de uma carta ao pegar um artefato).
      yield* answerPending(turn);
    }
  } catch (err) {
    console.error(`Bot ${botId} teve um erro inesperado no turno:`, err);
  }
  // Mesmo depois de um erro o turno precisa terminar, para a sala nunca travar.
  if (engine.state.phase === "playing" && engine.currentPlayer.id === botId) {
    yield* attempt(() => engine.endTurn(botId));
  }
}

/** Joga o turno de uma vez, sem pausas. */
export function runBotTurn(engine: GameEngine, botId: string) {
  const moves = botTurn(engine, botId);
  while (!moves.next().done);
}

/**
 * Joga sem pausas enquanto o jogador da vez for um bot. A sala usa o marca-passo
 * (`botPacer.ts`); isto serve aos testes, que jogam partidas inteiras de uma vez. O limite
 * protege contra um defeito fazer isso girar para sempre. Devolve se algum bot jogou.
 */
export function runBotTurns(engine: GameEngine, isBot: (playerId: string) => boolean): boolean {
  let ranAny = false;
  for (let guard = 0; guard < 20 && engine.state.phase === "playing"; guard++) {
    const { id } = engine.currentPlayer;
    if (!isBot(id)) break;
    runBotTurn(engine, id);
    ranAny = true;
  }
  return ranAny;
}
