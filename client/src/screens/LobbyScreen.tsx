import { useState } from "react";
import { motion } from "framer-motion";
import { Avatar } from "../components/Avatar";
import { BotLevelPicker } from "../components/BotLevelPicker";
import { PLAYER_COLORS } from "../game/playerColors";
import { BOT_STYLE_LABELS } from "../game/botStyles";
import type { BotLevel, RoomSnapshot } from "../net/snapshot";
import { Icon } from "../components/Icon";

interface LobbyScreenProps {
  roomCode: string;
  mySessionId: string;
  snapshot: RoomSnapshot;
  onToggleReady: () => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onSetColor: (color: string) => void;
  onSetBotLevel: (level: BotLevel) => void;
  onStartGame: () => void;
  onLeave: () => void;
}

export function LobbyScreen({
  roomCode,
  mySessionId,
  snapshot,
  onToggleReady,
  onAddBot,
  onRemoveBot,
  onSetColor,
  onSetBotLevel,
  onStartGame,
  onLeave,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState(false);
  const me = snapshot.players.find((p) => p.id === mySessionId);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard indisponível (ex: contexto não seguro) — sem-op, o código continua visível na tela
    }
  };

  const allReady = snapshot.players.length > 0 && snapshot.players.every((p) => p.ready);

  return (
    <main className="min-h-dvh bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-[max(1rem,env(safe-area-inset-top))] text-slate-100">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <header className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">Código da sala</p>
            <button
              onClick={copyCode}
              className="font-mono text-lg font-bold tracking-widest text-amber-400"
            >
              {roomCode}{" "}
              {copied ? (
                <Icon name="check" label="Copiado" />
              ) : (
                <span className="text-xs font-semibold tracking-normal text-amber-200/80">copiar</span>
              )}
            </button>
          </div>
          <button onClick={onLeave} className="rounded-lg px-3 py-2 text-sm text-slate-400 active:bg-slate-800">
            Sair
          </button>
        </header>

        <section className="rounded-2xl bg-slate-900/70 p-4 shadow-xl ring-1 ring-white/10">
          <h2 className="mb-2 text-sm font-semibold text-slate-300">
            Jogadores ({snapshot.players.length}/4)
          </h2>
          {/* Sem AnimatePresence: exit nunca completa nesse ambiente (framer-motion 12 +
              React 19) — remover um bot/jogador deixaria a linha antiga travada na tela
              pra sempre. Sem exit, a linha só some instantâneo; entrada continua animada. */}
          <ul className="space-y-2">
            {snapshot.players.map((p) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between rounded-xl bg-slate-800 px-4 py-3"
                >
                  <span className="flex items-center gap-2">
                    <Avatar name={p.name} color={p.color} />
                    <span className={p.connected ? "" : "text-slate-500 line-through"}>
                      {p.name}
                      {p.isBot && (
                        <span className="ml-1.5 inline-flex items-center gap-1 text-xs text-slate-400">
                          <Icon name="bot" label="Bot" className="h-4 w-4" />
                          <span>{BOT_STYLE_LABELS[p.botStyle]}</span>
                        </span>
                      )}
                      {!p.connected && " (desconectado)"}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-semibold ${
                        p.ready ? "bg-emerald-600 text-emerald-50" : "bg-slate-700 text-slate-400"
                      }`}
                    >
                      {p.ready ? "Pronto" : "Aguardando"}
                    </span>
                    {p.isBot && (
                      <button
                        onClick={() => onRemoveBot(p.id)}
                        className="rounded-md px-2 py-1 text-xs font-semibold text-red-400 active:bg-slate-700"
                      >
                        Remover
                      </button>
                    )}
                  </span>
                </motion.li>
            ))}
          </ul>
          {snapshot.players.length < 4 && (
            <button
              onClick={onAddBot}
              className="mt-2 w-full rounded-xl bg-slate-700 px-4 py-2.5 text-sm font-semibold active:scale-[0.98]"
            >
              <Icon name="bot" className="mr-1.5 h-5 w-5" />
              Adicionar Bot
            </button>
          )}
          <BotLevelPicker level={snapshot.botLevel} onChange={onSetBotLevel} />
        </section>

        {me && (
          <section className="rounded-2xl bg-slate-900/70 p-4 shadow-xl ring-1 ring-white/10">
            <h2 className="mb-2 text-sm font-semibold text-slate-300">Sua cor</h2>
            <div className="flex gap-2">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSetColor(c.hex)}
                  aria-label={`Escolher cor ${c.id}`}
                  className={`h-11 w-11 rounded-full ring-2 ring-offset-2 ring-offset-slate-900 active:scale-95 ${
                    me.color === c.hex ? "ring-white" : "ring-transparent"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </section>
        )}

        <section className="grid grid-cols-2 gap-3">
          <button
            onClick={onToggleReady}
            className="rounded-xl bg-slate-700 px-4 py-4 text-base font-semibold active:scale-[0.98]"
          >
            Pronto / Não pronto
          </button>
          <button
            onClick={onStartGame}
            disabled={!allReady}
            className="rounded-xl bg-amber-500 px-4 py-4 text-base font-semibold text-slate-950 active:scale-[0.98] disabled:opacity-50"
          >
            Começar partida
          </button>
        </section>

        <section className="rounded-2xl bg-slate-900/70 p-4 shadow-xl ring-1 ring-white/10">
          <h2 className="mb-2 text-sm font-semibold text-slate-300">Eventos</h2>
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm text-slate-400">
            {snapshot.log.length === 0 && <li className="italic">Nenhum evento ainda.</li>}
            {[...snapshot.log].reverse().map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
