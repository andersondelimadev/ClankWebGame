/**
 * A ligação com o servidor do jogo. Não sabe nada de React nem de tela: conta o que
 * acontece para quem a criou (`ConnectionListener`).
 */
import { Client, type Room } from "colyseus.js";
import type { GameEvent } from "@clank/engine";
import { reconnectTokens } from "./reconnectToken";
import { SERVER_HTTP_URL, SERVER_URL } from "./serverUrl";
import { toSnapshot, type RoomSnapshot, type WatchOptions } from "./snapshot";

export interface ConnectionListener {
  joined: (sessionId: string) => void;
  snapshot: (snapshot: RoomSnapshot) => void;
  hand: (cards: string[]) => void;
  events: (events: GameEvent[]) => void;
  rejected: (message: string) => void;
  left: () => void;
  reconnecting: (active: boolean) => void;
}

export function createConnection(listener: ConnectionListener) {
  const client = new Client(SERVER_URL);
  let room: Room | null = null;
  /**
   * Trava contra reconexão concorrente — bug real de playtest ("as mesmas notificações
   * aparecem ~3 vezes"): `onLeave` pode disparar mais de uma vez para uma única queda, e
   * `room` fica `null` durante todo o `await`. A trava é marcada ANTES de qualquer espera,
   * para uma segunda chamada não abrir outra conexão em paralelo.
   */
  let reconnectLock = false;

  function publish(source: Room) {
    const snapshot = toSnapshot(source.state);
    if (snapshot) listener.snapshot(snapshot);
  }

  function bind(next: Room) {
    // O colyseus.js pode reaproveitar a mesma instância numa reconexão: sem isto, os
    // ouvintes se acumulariam.
    next.removeAllListeners();
    room = next;
    listener.joined(next.sessionId);
    publish(next);
    reconnectTokens.save(next.reconnectionToken);
    next.onStateChange(() => publish(next));
    next.onMessage("hand", (cards: string[]) => listener.hand(cards));
    next.onMessage("events", (events: GameEvent[]) => listener.events(events));
    next.onMessage("error", (message: string) => listener.rejected(message));
    next.onLeave(() => {
      room = null;
      listener.left();
      // Na saída voluntária o token já foi apagado e nada acontece; numa queda, volta sozinho.
      // Só o token desta aba: o de outra não é um assento para onde voltar.
      void reconnect(reconnectTokens.own());
    });
  }

  async function reconnect(token = reconnectTokens.read()) {
    if (!token || room || reconnectLock) return;
    reconnectLock = true;
    listener.reconnecting(true);
    try {
      bind(await client.reconnect(token));
    } catch {
      reconnectTokens.clear({ voluntary: false });
    } finally {
      reconnectLock = false;
      listener.reconnecting(false);
    }
  }

  return {
    reconnect,
    async create(name: string) {
      const created = await client.create("clank", {});
      bind(created);
      created.send("set_name", name);
    },
    async join(code: string, name: string) {
      const res = await fetch(`${SERVER_HTTP_URL}/room-code/${encodeURIComponent(code.trim())}`);
      if (!res.ok) throw new Error("Sala não encontrada.");
      const { roomId } = (await res.json()) as { roomId: string };
      const joined = await client.joinById(roomId, {});
      bind(joined);
      joined.send("set_name", name);
    },
    /** Cria uma sala só para assistir: o servidor senta os bots e começa a partida. */
    async watchBots(options?: WatchOptions) {
      const created = await client.create("clank", {});
      bind(created);
      // Campo a campo: quem chama pode passar outra coisa (como o evento de um clique).
      created.send("watch_bots", { botCount: options?.botCount, level: options?.level });
    },
    send(message: string, argument?: unknown) {
      room?.send(message, argument);
    },
    leave() {
      reconnectTokens.clear({ voluntary: true });
      void room?.leave();
    },
  };
}
