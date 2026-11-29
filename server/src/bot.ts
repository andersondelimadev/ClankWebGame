/**
 * O bot: segue o `TURN_PLAN` com o jeito do seu perfil (`botProfiles.ts`). O objetivo vem
 * antes dos gastos: anda (usando Swords nos túneis), depois compra e luta com a sobra. O
 * caminho vem de `botRoute.ts` e as compras de `botCards.ts`. O bot não aplica regras: tenta
 * a jogada e, se o motor recusar, segue em frente.
 *
 * Os passos são geradores: param (`yield`) depois de cada jogada aceita. Assim o bot diz
 * O QUE fazer, e quem consome decide QUANDO pedir a próxima jogada.
 */
import {
  BOARD,
  getCard,
  type GameEngine,
  type PendingOf,
  type PendingType,
  type PickTarget,
  type PlayerState,
} from "@clank/engine";
import { offers, type Currency } from "./botCards.js";
import { BOT_PROFILES, type BotProfile, type BotStyle } from "./botProfiles.js";
import { goalRoom, nextStepToGoal } from "./botRoute.js";

/** O que cada passo enxerga. */
interface BotTurn {
  engine: GameEngine;
  botId: string;
  profile: BotProfile;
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
  teleport: function* ({ engine, botId, me, profile }) {
    // O teleporte é obrigatório: sem objetivo à vista, vai para a primeira sala vizinha.
    const target = nextStepToGoal(engine.state, me(), profile) ?? BOARD.rooms[me().roomId]?.tunnels[0]?.to;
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

/** Compra (Skill) ou luta (Swords) pela melhor oferta, até nada mais servir. */
const spend = (currency: Currency): Step =>
  function* (turn) {
    for (let guard = 0; guard < 20; guard++) {
      if (turn.me().resources[currency] < 0 || turn.engine.currentPlayer.id !== turn.botId) return;
      let took = false;
      for (const offer of offers(turn.engine, turn.botId, currency, turn.profile)) {
        took = yield* attempt(offer.take);
        if (took) break;
      }
      yield* answerPending(turn);
      if (!took) return;
    }
  };

/** O que fazer na sala onde está: pegar o artefato que procurava, comprar ou sair. */
const interact: Step = function* (turn) {
  const { engine, botId, me, profile } = turn;
  const room = BOARD.rooms[me().roomId];
  // O Ídolo de Macaco não precisa de passo: o motor o entrega ao entrar na sala.
  if (room?.artifactValue !== undefined && goalRoom(engine.state, me(), profile) === room.id) {
    yield* attempt(() => engine.takeArtifact(botId));
    yield* answerPending(turn);
  }
  if (room?.isMarket) {
    for (const item of profile.market) {
      if (yield* attempt(() => engine.buyMarketItem(botId, item))) break;
    }
  }
  if (room?.isEntrance && me().artifactsCarried > 0) yield* attempt(() => engine.leaveDungeon(botId));
};

/** Anda em direção ao objetivo, aproveitando cada sala por onde passa. */
const walk: Step = function* (turn) {
  for (let guard = 0; guard < 12; guard++) {
    yield* interact(turn);
    if (turn.engine.currentPlayer.id !== turn.botId) return;
    const roomId = nextStepToGoal(turn.engine.state, turn.me(), turn.profile);
    // O motor recusa quando faltam Boots; o bot então espera o próximo turno.
    if (!roomId || !(yield* attempt(() => turn.engine.movePlayer(turn.botId, roomId)))) return;
    yield* answerPending(turn);
  }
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

/**
 * A ordem do turno. Um comportamento novo entra como um passo a mais. Anda antes de lutar,
 * para as Swords servirem primeiro aos túneis; anda de novo porque cartas compradas e jogadas
 * podem dar mais Boots.
 */
const TURN_PLAN: Step[] = [
  playHand,
  walk,
  spend("skill"),
  playHand,
  walk,
  spend("swords"),
  interact,
  playLeftovers,
];

/** As jogadas de um turno inteiro, terminando com a passagem da vez. */
export function* botTurn(engine: GameEngine, botId: string, style: BotStyle = "cautious"): BotMoves {
  const me = () => engine.state.players.find((p) => p.id === botId)!;
  const turn: BotTurn = { engine, botId, me, profile: BOT_PROFILES[style] };
  try {
    yield* answerPending(turn);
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
export function runBotTurn(engine: GameEngine, botId: string, style?: BotStyle) {
  const moves = botTurn(engine, botId, style);
  while (!moves.next().done);
}

/**
 * Joga sem pausas enquanto o jogador da vez for um bot. A sala usa o marca-passo
 * (`botPacer.ts`); isto serve aos testes, que jogam partidas inteiras de uma vez. O limite
 * protege contra um defeito fazer isso girar para sempre. Devolve se algum bot jogou.
 */
export function runBotTurns(
  engine: GameEngine,
  isBot: (playerId: string) => boolean,
  styleOf: (playerId: string) => BotStyle = () => "cautious",
): boolean {
  let ranAny = false;
  for (let guard = 0; guard < 20 && engine.state.phase === "playing"; guard++) {
    const { id } = engine.currentPlayer;
    if (!isBot(id)) break;
    runBotTurn(engine, id, styleOf(id));
    ranAny = true;
  }
  return ranAny;
}
