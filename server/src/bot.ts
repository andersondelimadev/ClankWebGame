/**
 * IA bem simples só pra dar um oponente pra testar sozinho — não é estratégica de verdade.
 * O turno segue o `TURN_PLAN`; escolhas e descartes recebem a primeira alternativa, e o
 * caminho vem de `botRoute.ts`. O bot não aplica regras: tenta a jogada e, se o motor
 * recusar, segue em frente.
 */
import { BOARD, getCard, type CardDefinition, type GameEngine, type PendingType, type PlayerState } from "@clank/engine";
import { nextStepToGoal } from "./botRoute.js";

/** O que cada passo enxerga. */
interface BotTurn {
  engine: GameEngine;
  botId: string;
  /** Consulta o motor a cada uso: ele é a fonte da verdade. */
  me: () => PlayerState;
}

type Step = (turn: BotTurn) => void;

/** Tenta uma jogada e diz se o motor aceitou. */
function attempt(action: () => void): boolean {
  try {
    action();
    return true;
  } catch {
    return false;
  }
}

/** Como o bot responde cada tipo de decisão. Devolve se conseguiu responder. */
const PENDING_ANSWERS: Record<PendingType, (turn: BotTurn) => boolean> = {
  choice: ({ engine, botId }) => attempt(() => engine.resolveChoice(botId, 0)),
  discard: ({ engine, botId, me }) => {
    const cardId = me().hand[0];
    return cardId !== undefined && attempt(() => engine.resolveDiscardChoice(botId, cardId));
  },
  teleport: ({ engine, botId, me }) => {
    // O teleporte é obrigatório: sem objetivo à vista, vai para a primeira sala vizinha.
    const target = nextStepToGoal(engine.state, me()) ?? BOARD.rooms[me().roomId]?.tunnels[0]?.to;
    return target !== undefined && attempt(() => engine.teleportTo(botId, target));
  },
};

/** O limite protege contra decisões que gerem outras sem parar. */
const answerPending: Step = (turn) => {
  for (let guard = 0; guard < 10; guard++) {
    const { pending } = turn.engine.state;
    if (!pending || !PENDING_ANSWERS[pending.type](turn)) return;
  }
};

const playHand: Step = (turn) => {
  for (const cardId of [...turn.me().hand]) {
    // Se falhar, `playLeftovers` tenta de novo no fim do turno.
    attempt(() => turn.engine.playCard(turn.botId, cardId));
    answerPending(turn);
  }
};

/** Um jeito de gastar recurso em cartas: o que muda entre comprar e lutar. */
interface Spending {
  resource: "skill" | "swords";
  wants: (card: CardDefinition) => boolean;
  costOf: (card: CardDefinition) => number;
  takeFromRow: (turn: BotTurn, slotIndex: number) => void;
}

const BUYING: Spending = {
  resource: "skill",
  wants: (card) => card.kind !== "monster",
  costOf: (card) => card.skillCost ?? 0,
  takeFromRow: ({ engine, botId }, slotIndex) => engine.acquireCard(botId, slotIndex),
};

const FIGHTING: Spending = {
  resource: "swords",
  wants: (card) => card.kind === "monster",
  costOf: (card) => card.swordCost ?? 0,
  takeFromRow: ({ engine, botId }, slotIndex) => engine.fightMonster(botId, slotIndex),
};

function affordable(turn: BotTurn, spending: Spending, cardId: string): boolean {
  const card = getCard(cardId);
  return spending.wants(card) && spending.costOf(card) <= turn.me().resources[spending.resource];
}

/** Posição da carta mais barata da fileira que dá para pagar, ou -1. */
function cheapestSlot(turn: BotTurn, spending: Spending): number {
  let best = -1;
  let bestCost = Infinity;
  turn.engine.state.dungeonRow.slots.forEach((cardId, index) => {
    if (!cardId || !affordable(turn, spending, cardId)) return;
    const cost = spending.costOf(getCard(cardId));
    if (cost < bestCost) {
      best = index;
      bestCost = cost;
    }
  });
  return best;
}

function takeFromReserve(turn: BotTurn, spending: Spending): boolean {
  return Object.entries(turn.engine.state.reserve.remaining).some(
    ([cardId, count]) =>
      count > 0 &&
      affordable(turn, spending, cardId) &&
      attempt(() => turn.engine.acquireFromReserve(turn.botId, cardId)),
  );
}

/** Gasta repetidamente na opção mais barata: primeiro a fileira, depois a Reserva. */
const spend =
  (spending: Spending): Step =>
  (turn) => {
    for (let guard = 0; guard < 20; guard++) {
      if (turn.me().resources[spending.resource] <= 0) return;
      const slot = cheapestSlot(turn, spending);
      const took =
        (slot !== -1 && attempt(() => spending.takeFromRow(turn, slot))) || takeFromReserve(turn, spending);
      answerPending(turn);
      if (!took) return;
    }
  };

/** Ídolo de Macaco não precisa de passo: o motor o entrega ao entrar na sala. */
const takeArtifact: Step = ({ engine, botId }) => {
  attempt(() => engine.takeArtifact(botId));
};

/** Anda em direção ao objetivo, pegando o artefato assim que chega até ele. */
const walk: Step = (turn) => {
  for (let guard = 0; guard < 10; guard++) {
    const roomId = nextStepToGoal(turn.engine.state, turn.me());
    // O motor recusa quando faltam Boots; o bot então espera o próximo turno.
    if (!roomId || !attempt(() => turn.engine.movePlayer(turn.botId, roomId))) return;
    answerPending(turn);
    takeArtifact(turn);
  }
};

const leaveWithArtifact: Step = ({ engine, botId, me }) => {
  const { roomId, artifactsCarried } = me();
  if (BOARD.rooms[roomId]?.isEntrance && artifactsCarried > 0) attempt(() => engine.leaveDungeon(botId));
};

/**
 * CONFIRMADO no manual oficial: a mão inteira precisa ser jogada antes de terminar o turno.
 * Se alguma carta ficou para trás, tenta de novo — sem isso o bot travaria no próprio turno.
 */
const playLeftovers: Step = (turn) => {
  for (let guard = 0; guard < 10 && turn.me().hand.length > 0; guard++) {
    answerPending(turn);
    const cardId = turn.me().hand[0];
    if (!cardId || !attempt(() => turn.engine.playCard(turn.botId, cardId))) return;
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

/** Joga um turno inteiro. O `finally` garante que o turno termina, para a sala nunca travar. */
export function runBotTurn(engine: GameEngine, botId: string) {
  const turn: BotTurn = { engine, botId, me: () => engine.state.players.find((p) => p.id === botId)! };
  try {
    for (const step of TURN_PLAN) step(turn);
  } catch (err) {
    console.error(`Bot ${botId} teve um erro inesperado no turno:`, err);
  } finally {
    // Se nem isto funcionar, o limite de `runBotTurns` evita um laço infinito.
    attempt(() => {
      if (engine.state.phase === "playing" && engine.currentPlayer.id === botId) engine.endTurn(botId);
    });
  }
}

/**
 * Joga enquanto o jogador da vez for um bot — cobre 2+ bots seguidos, ou um bot começar.
 * O limite protege contra um defeito fazer isso girar para sempre. Devolve se algum bot jogou.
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
