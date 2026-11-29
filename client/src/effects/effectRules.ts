/**
 * O que animar a partir do que aconteceu. Função pura: recebe os eventos de um envio e
 * devolve o plano (selos por jogador, cena do dragão, quem se feriu). Não conhece React.
 *
 * Os turnos dos bots chegam todos de uma vez; por isso o que se repete é SOMADO, e cada
 * jogador mostra só os selos mais importantes.
 */
import { COUNTDOWN_TRACK_SIZE, getCard, type GameEvent, type MarketItemId, type Treasure } from "@clank/engine";
import type { IconName } from "../game/iconNames";

/** Com três, o último cobria a vida e os pontos do painel. */
export const MAX_BADGES_PER_PLAYER = 2;

export type BadgeTone = "good" | "bad" | "neutral";

export interface Badge {
  playerId: string;
  icon: IconName;
  label: string;
  tone: BadgeTone;
}

export interface DragonScene {
  attacks: number;
  /** Dono de cada cubo, na ordem do sorteio; `null` = cubo preto. */
  cubes: (string | null)[];
  /** Dano que o dragão causou a cada jogador. */
  damage: Record<string, number>;
}

export interface EffectPlan {
  badges: Badge[];
  dragon: DragonScene | null;
  /** Dano total de cada jogador, de qualquer origem. */
  hurt: Record<string, number>;
}

/** O que um jogador fez neste envio, já somado. */
interface Tally {
  knockedOut: boolean;
  escaped: boolean;
  damage: number;
  healed: number;
  exhausted: boolean;
  treasures: Treasure[];
  countdown: number;
  items: MarketItemId[];
  monsters: string[];
  acquired: string[];
  trashed: string[];
  clank: number;
  played: number;
}

const emptyTally = (): Tally => ({
  knockedOut: false,
  escaped: false,
  damage: 0,
  healed: 0,
  exhausted: false,
  treasures: [],
  countdown: 0,
  items: [],
  monsters: [],
  acquired: [],
  trashed: [],
  clank: 0,
  played: 0,
});

type Collect = {
  [Type in GameEvent["type"]]: (
    event: Extract<GameEvent, { type: Type }>,
    tallyOf: (playerId: string) => Tally,
    scene: () => DragonScene,
  ) => void;
};

/** Animado em outro lugar: o peão desliza no mapa e a faixa troca de turno. */
const elsewhere = () => {};

/** Um tipo novo de evento só compila depois de dizer como se anima. */
const COLLECT: Collect = {
  cardPlayed: ({ playerId }, of) => void of(playerId).played++,
  cardAcquired: ({ playerId, cardId }, of) => void of(playerId).acquired.push(cardId),
  monsterDefeated: ({ playerId, cardId }, of) => void of(playerId).monsters.push(cardId),
  clankChanged: ({ playerId, delta }, of) => void (of(playerId).clank += delta),
  itemBought: ({ playerId, item }, of) => void of(playerId).items.push(item),
  roomEffect: ({ playerId, effect }, of) => {
    if (effect === "healingFountain") of(playerId).healed++;
    else of(playerId).exhausted = true;
  },
  treasureObtained: ({ playerId, treasure }, of) => void of(playerId).treasures.push(treasure),
  playerEscaped: ({ playerId }, of) => void (of(playerId).escaped = true),
  playerDamaged: ({ playerId, amount, source }, of, scene) => {
    of(playerId).damage += amount;
    if (source === "dragon") {
      const { damage } = scene();
      damage[playerId] = (damage[playerId] ?? 0) + amount;
    }
  },
  playerKnockedOut: ({ playerId }, of) => void (of(playerId).knockedOut = true),
  countdownAdvanced: ({ playerId, space }, of) => void (of(playerId).countdown = space),
  dragonAttacked: ({ cubes }, _of, scene) => {
    const current = scene();
    current.attacks++;
    current.cubes.push(...cubes);
  },
  cardTrashed: ({ playerId, cardId }, of) => void of(playerId).trashed.push(cardId),
  // A fileira anima a carta que sai.
  rowCardReplaced: elsewhere,
  playerMoved: elsewhere,
  turnChanged: elsewhere,
  gameEnded: elsewhere,
};

export const ITEM_NAMES: Record<MarketItemId, string> = { key: "Chave-mestra", backpack: "Mochila", crown: "Coroa" };

const TREASURE_BADGE: {
  [Kind in Treasure["kind"]]: (t: Extract<Treasure, { kind: Kind }>) => { icon: IconName; label: string };
} = {
  artifact: ({ value }) => ({ icon: "artifact", label: `Artefato ${value}` }),
  monkeyIdol: () => ({ icon: "monkey", label: "Ídolo de Macaco" }),
  secret: ({ name }) => ({ icon: "secret", label: name }),
};

type Draft = Omit<Badge, "playerId">;

const badge = (icon: IconName, label: string, tone: BadgeTone): Draft => ({ icon, label, tone });

/** Um nome quando é uma coisa só; a quantidade quando são várias. */
function summary(cardIds: string[], plural: (count: number) => string, single: (name: string) => string) {
  return cardIds.length === 1 ? single(getCard(cardIds[0]).nomePt) : plural(cardIds.length);
}

/** Do mais grave para o mais rotineiro: é nesta ordem que os selos disputam espaço. */
const BADGES: ((tally: Tally) => Draft[])[] = [
  (t) => (t.knockedOut ? [badge("skull", "nocauteado", "bad")] : []),
  (t) => (t.escaped ? [badge("escape", "escapou!", "good")] : []),
  (t) => (t.damage > 0 ? [badge("hurt", `−${t.damage} de vida`, "bad")] : []),
  (t) =>
    t.treasures.map((treasure) => {
      const draw = TREASURE_BADGE[treasure.kind] as (value: Treasure) => { icon: IconName; label: string };
      const { icon, label } = draw(treasure);
      return badge(icon, label, "good");
    }),
  (t) => (t.countdown > 0 ? [badge("hourglass", `contagem ${t.countdown}/${COUNTDOWN_TRACK_SIZE}`, "bad")] : []),
  (t) =>
    t.clank === 0 ? [] : [badge("clank", `${t.clank > 0 ? "+" : "−"}${Math.abs(t.clank)} Clank!`, t.clank > 0 ? "bad" : "good")],
  (t) => (t.healed > 0 ? [badge("heal", `+${t.healed} de vida`, "good")] : []),
  (t) => (t.exhausted ? [badge("exhausted", "exausto", "neutral")] : []),
  (t) => t.items.map((item) => badge("gold", `comprou ${ITEM_NAMES[item]}`, "good")),
  (t) => (t.monsters.length ? [badge("swords", summary(t.monsters, (n) => `venceu ${n} monstros`, (name) => `venceu ${name}`), "good")] : []),
  (t) => (t.acquired.length ? [badge("cart", summary(t.acquired, (n) => `+${n} cartas`, (name) => name), "neutral")] : []),
  (t) => (t.trashed.length ? [badge("discard", summary(t.trashed, (n) => `jogou fora ${n} cartas`, (name) => `jogou fora ${name}`), "neutral")] : []),
  (t) => (t.played > 0 ? [badge("cards", t.played === 1 ? "jogou 1 carta" : `jogou ${t.played} cartas`, "neutral")] : []),
];

export function planEffects(events: GameEvent[]): EffectPlan {
  const tallies = new Map<string, Tally>();
  let dragon: DragonScene | null = null;
  const tallyOf = (playerId: string) => {
    const tally = tallies.get(playerId) ?? emptyTally();
    tallies.set(playerId, tally);
    return tally;
  };
  const scene = () => (dragon ??= { attacks: 0, cubes: [], damage: {} });

  for (const event of events) {
    const collect = COLLECT[event.type] as (e: GameEvent, of: typeof tallyOf, s: typeof scene) => void;
    collect(event, tallyOf, scene);
  }

  const players = [...tallies];
  return {
    badges: players.flatMap(([playerId, tally]) =>
      BADGES.flatMap((draw) => draw(tally))
        .slice(0, MAX_BADGES_PER_PLAYER)
        .map((draft) => ({ playerId, ...draft })),
    ),
    dragon,
    hurt: Object.fromEntries(players.filter(([, t]) => t.damage > 0).map(([id, t]) => [id, t.damage])),
  };
}

/** Acontecimentos que mexem com a mesa toda, seja de quem forem. */
const TABLE_WIDE: Partial<Record<GameEvent["type"], true>> = {
  dragonAttacked: true,
  playerKnockedOut: true,
  playerEscaped: true,
  countdownAdvanced: true,
  gameEnded: true,
};

/**
 * Merece aviso no centro da tela? O que é só de um oponente aparece pequeno, no painel dele
 * (decisão do plano visual).
 */
export function isCentral(event: GameEvent, myId: string): boolean {
  return TABLE_WIDE[event.type] === true || ("playerId" in event && event.playerId === myId);
}
