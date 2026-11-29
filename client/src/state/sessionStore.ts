/**
 * O estado da sessão (Zustand). As telas leem daqui e pedem mudanças por `lobbyActions` e
 * `gameActions`; quem escreve é a conexão.
 */
import { create } from "zustand";
import { isCentral, planEffects } from "../effects/effectRules";
import { clearEffects, playEffects, showNarration } from "../effects/effectsStore";
import { narrate } from "../effects/narration";
import { prefersReducedEffects } from "../effects/preferences";
import { createConnection } from "../net/connection";
import type { EventPopup } from "../notices/notice";
import { createNoticeQueue } from "../notices/noticeQueue";
import { noticesFor } from "../notices/noticeRules";
import type { BotLevel, BotSpeed, RoomSnapshot, WatchOptions } from "../net/snapshot";
import { playCues } from "../sound/player";
import { soundsFor } from "../sound/soundRules";

const ACTION_ERROR_TTL_MS = 4000;

export interface SessionState {
  /** `null` fora de uma sala. */
  sessionId: string | null;
  snapshot: RoomSnapshot | null;
  /** A mão chega só para o dono, em mensagem própria. */
  hand: string[];
  /** Falha ao criar ou entrar em uma sala. */
  error: string | null;
  /** Jogada recusada pelo servidor; some sozinha. */
  actionError: string | null;
  /** Avisos do que acabou de acontecer na partida. */
  notices: EventPopup[];
  connecting: boolean;
  reconnecting: boolean;
}

export const useSession = create<SessionState>()(() => ({
  sessionId: null,
  snapshot: null,
  hand: [],
  error: null,
  actionError: null,
  notices: [],
  connecting: false,
  reconnecting: false,
}));

const set = useSession.setState;
const showNotices = createNoticeQueue((change) => set((state) => ({ notices: change(state.notices) })));

export const connection = createConnection({
  joined: (sessionId) => set({ sessionId }),
  snapshot: (snapshot) => set({ snapshot }),
  hand: (hand) => set({ hand }),
  // Os eventos alimentam as animações e os avisos. Eles chegam depois do estado, então os
  // nomes dos jogadores já estão atualizados.
  events: (events) => {
    const { snapshot, sessionId } = useSession.getState();
    const myId = sessionId ?? "";
    const reduced = prefersReducedEffects();
    const nameOf = (id: string) => snapshot?.players.find((p) => p.id === id)?.name ?? "?";
    // Os avisos entram depois da cena do dragão: o resumo do ataque fica para ler com calma.
    const notices = noticesFor(events, nameOf, (event) => isCentral(event, myId));
    playEffects(planEffects(events), myId, reduced, () => showNotices(notices));
    playCues(
      soundsFor(events, {
        myId,
        playing: snapshot?.players.some((p) => p.id === myId) ?? false,
        fastBots: snapshot?.botSpeed === "fast" && snapshot.players.some((p) => p.isBot),
      }),
    );
    const told = narrate(events, nameOf);
    // A linha é dos bots: as jogadas deles e o que atinge a mesa em que eles estão.
    const fromBots = (p: { isBot: boolean; id: string }) => p.isBot && (told?.playerId ?? p.id) === p.id;
    if (told && snapshot?.players.some(fromBots)) showNarration(told);
  },
  rejected: (actionError) => {
    set({ actionError });
    setTimeout(() => set({ actionError: null }), ACTION_ERROR_TTL_MS);
  },
  left: () => {
    clearEffects();
    set({ sessionId: null, snapshot: null, hand: [], notices: [] });
  },
  reconnecting: (reconnecting) => set({ reconnecting }),
});

/** Entra em uma sala, mostrando o andamento e a falha, se houver. */
async function enter(attempt: () => Promise<void>, fallbackMessage: string) {
  set({ connecting: true, error: null });
  try {
    await attempt();
  } catch (err) {
    set({ error: err instanceof Error ? err.message : fallbackMessage });
  } finally {
    set({ connecting: false });
  }
}

export const lobbyActions = {
  createRoom: (name: string) => enter(() => connection.create(name), "Falha ao criar sala."),
  joinRoom: (code: string, name: string) => enter(() => connection.join(code, name), "Sala não encontrada."),
  toggleReady: () => connection.send("toggle_ready"),
  addBot: () => connection.send("add_bot"),
  removeBot: (botId: string) => connection.send("remove_bot", botId),
  setColor: (color: string) => connection.send("set_color", color),
  startGame: () => connection.send("start_game"),
  watchBots: (options?: WatchOptions) => enter(() => connection.watchBots(options), "Falha ao criar sala."),
  setBotLevel: (level: BotLevel) => connection.send("set_bot_level", level),
  setBotSpeed: (speed: BotSpeed) => connection.send("set_bot_speed", speed),
  leaveRoom: () => connection.leave(),
};
