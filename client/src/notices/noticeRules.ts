/**
 * Quais acontecimentos viram aviso no meio da tela, e com que texto. Lê os eventos do jogo
 * (dados), nunca o texto do registro. Função pura: não conhece React nem rede.
 */
import {
  BOARD,
  COUNTDOWN_TRACK_SIZE,
  MAJOR_SECRETS_REFERENCE,
  MINOR_SECRETS_REFERENCE,
  MONKEY_IDOL_VALUE,
  type DamageSource,
  type GameEvent,
  type Treasure,
} from "@clank/engine";
import type { NoticeContent } from "./notice";

type PlayerName = (playerId: string) => string;

interface Context {
  name: PlayerName;
  /** O que veio logo depois, no mesmo envio. */
  following: GameEvent[];
}

type Rules = {
  [Type in GameEvent["type"]]: (event: Extract<GameEvent, { type: Type }>, context: Context) => NoticeContent | null;
};

/** Cartas e movimento já têm retorno próprio na tela: avisar também viraria ruído. */
const silent = () => null;

const SECRETS = [...MAJOR_SECRETS_REFERENCE, ...MINOR_SECRETS_REFERENCE];

/** Quem se feriu neste ataque: os danos do dragão até o próximo ataque. */
function dragonVictims({ following, name }: Context): string[] {
  const damage = new Map<string, number>();
  for (const event of following) {
    if (event.type === "dragonAttacked") break;
    if (event.type !== "playerDamaged" || event.source !== "dragon") continue;
    damage.set(event.playerId, (damage.get(event.playerId) ?? 0) + event.amount);
  }
  return [...damage].map(([id, amount]) => (amount > 1 ? `${name(id)} (${amount})` : name(id)));
}

const treasureNotice: {
  [Kind in Treasure["kind"]]: (treasure: Extract<Treasure, { kind: Kind }>, who: string, room: string) => NoticeContent;
} = {
  artifact: ({ value }, who, room) => ({
    kind: "artifact",
    icon: "💎",
    text: `${who} pegou um artefato (${value} pontos) em ${room}! O dragão está mais irritado.`,
  }),
  monkeyIdol: ({ name }, who) => ({
    kind: "idol",
    icon: "🐵",
    text: `${who} pegou o Ídolo de Macaco "${name}" (${MONKEY_IDOL_VALUE} pontos)!`,
  }),
  secret: ({ name, major }, who) => {
    const effect = SECRETS.find((secret) => secret.nomePt === name)?.effect ?? "";
    return {
      kind: "secret",
      icon: "✨",
      text: `${who} encontrou um Segredo ${major ? "Maior" : "Menor"} (${name}): ${effect}`.trim(),
    };
  },
};

/** Dano do dragão e do colapso já são contados no aviso do próprio ataque. */
const damageNotice: Record<DamageSource, (who: string, amount: number) => NoticeContent | null> = {
  tunnel: (who, amount) => ({
    kind: "damage",
    icon: "⚔️",
    text: `${who} levou ${amount} de dano passando por um túnel com monstro.`,
  }),
  dragon: silent,
  countdown: silent,
};

/** Um tipo novo de evento só compila depois de ganhar a sua regra aqui. */
const RULES: Rules = {
  cardPlayed: silent,
  cardAcquired: silent,
  monsterDefeated: silent,
  clankChanged: silent,
  itemBought: silent,
  playerMoved: silent,
  turnChanged: silent,
  roomEffect: ({ playerId, effect }, { name }) =>
    effect === "healingFountain"
      ? { kind: "heal", icon: "💚", text: `${name(playerId)} entrou numa Fonte de Cura: -1 dano.` }
      : null,
  treasureObtained: ({ playerId, roomId, treasure }, { name }) =>
    // A tabela garante que cada tipo de tesouro recebe a função do seu próprio formato.
    (treasureNotice[treasure.kind] as (t: Treasure, who: string, room: string) => NoticeContent)(
      treasure,
      name(playerId),
      BOARD.rooms[roomId]?.name ?? roomId,
    ),
  playerEscaped: ({ playerId }, { name }) => ({
    kind: "escape",
    icon: "🏃",
    text: `${name(playerId)} escapou da masmorra!`,
  }),
  dragonAttacked: ({ cubes }, context) => {
    const victims = dragonVictims(context);
    const black = cubes.filter((owner) => owner === null).length;
    const result = victims.length > 0 ? `${victims.join(", ")} levou(aram) dano` : "nenhum jogador atingido";
    return {
      kind: "dragon",
      icon: "🐉",
      text: `O dragão atacou! ${cubes.length} cubo(s) sorteado(s): ${result}${black > 0 ? ` (${black} preto(s))` : ""}.`,
    };
  },
  playerDamaged: ({ playerId, amount, source }, { name }) => damageNotice[source](name(playerId), amount),
  playerKnockedOut: ({ playerId }, { name }) => ({
    kind: "knockout",
    icon: "💀",
    text: `${name(playerId)} foi nocauteado!`,
  }),
  countdownAdvanced: ({ space }) =>
    space >= COUNTDOWN_TRACK_SIZE
      ? {
          kind: "dragon",
          icon: "🐉",
          text: "A Contagem Regressiva chegou ao fim — o dragão acordou de vez! Quem estava na masmorra foi nocauteado.",
        }
      : null,
  gameEnded: ({ winnerId, scores }, { name }) => ({
    kind: "gameEnd",
    icon: "🏆",
    text: winnerId
      ? `A partida terminou! ${name(winnerId)} venceu com ${scores[winnerId]} pontos.`
      : "A partida terminou.",
  }),
};

/** `wants` escolhe o que vira aviso sem esconder os eventos seguintes, que completam o texto. */
export function noticesFor(
  events: GameEvent[],
  name: PlayerName,
  wants: (event: GameEvent) => boolean = () => true,
): NoticeContent[] {
  return events.flatMap((event, index) => {
    if (!wants(event)) return [];
    const rule = RULES[event.type] as (event: GameEvent, context: Context) => NoticeContent | null;
    return rule(event, { name, following: events.slice(index + 1) }) ?? [];
  });
}
