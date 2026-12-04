import { compareStandings } from "@clank/engine";
import { motion } from "framer-motion";
import { Avatar } from "../components/Avatar";
import type { PlayerSnapshot, RoomSnapshot } from "../net/snapshot";
import { Icon } from "../components/Icon";
import { ScoreSheet } from "../components/ScoreSheet";

interface EndScreenProps {
  snapshot: RoomSnapshot;
  onLeave: () => void;
}

/** O que contar ao lado do nome; quem escapou não precisa de nota. */
const OUTCOME_NOTES: Partial<Record<PlayerSnapshot["outcome"], { text: string; tone: string }>> = {
  rescued: { text: "resgatado", tone: "text-slate-400" },
  eliminated: { text: "eliminado", tone: "text-red-400" },
};

function OutcomeNote({ outcome, highlighted }: { outcome: PlayerSnapshot["outcome"]; highlighted: boolean }) {
  const note = OUTCOME_NOTES[outcome];
  if (!note) return null;
  return <span className={`text-xs font-normal ${highlighted ? "text-slate-800" : note.tone}`}>({note.text})</span>;
}

export function EndScreen({ snapshot, onLeave }: EndScreenProps) {
  const eliminated = (p: PlayerSnapshot) => p.outcome === "eliminated";
  const standing = (p: PlayerSnapshot) => ({
    score: p.finalScore,
    artifactPoints: p.artifactPoints,
    eliminated: eliminated(p),
  });
  const ranked = [...snapshot.players].sort((a, b) => compareStandings(standing(a), standing(b)));
  const winner = ranked.find((p) => !eliminated(p));
  const contenders = ranked.filter((p) => !eliminated(p));
  const tied = contenders.length > 1 && contenders[0].finalScore === contenders[1].finalScore;

  return (
    <main className="min-h-dvh flex items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-[max(1rem,env(safe-area-inset-top))] text-slate-100">
      <div className="w-full max-w-3xl space-y-6 py-4">
        <header className="text-center space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-amber-400">Partida encerrada!</h1>
          <p className="text-sm text-slate-400">
            {winner ? `${winner.name} venceu com ${winner.finalScore} pontos.` : "Ninguém escapou do dragão."}
          </p>
        </header>

        <section className="rounded-2xl bg-slate-900/70 p-4 shadow-xl ring-1 ring-white/10">
          <ul className="space-y-2">
            {ranked.map((p, i) => (
              <motion.li
                key={p.id}
                // Do último colocado ao vencedor, que chega por fim.
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.18 * (ranked.length - 1 - i) }}
                className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                  p === winner ? "bg-amber-500 text-slate-950" : "bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2 font-semibold">
                  {p === winner ? <Icon name="trophy" label="Vencedor" className="h-6 w-6" /> : `${i + 1}º`}
                  <Avatar name={p.name} color={p.color} />
                  {p.name}
                  <OutcomeNote outcome={p.outcome} highlighted={p === winner} />
                </span>
                <span className="font-mono">{p.finalScore} pts</span>
              </motion.li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="contagem" className="space-y-3">
          <div>
            <h2 id="contagem" className="text-sm font-semibold text-slate-300">
              Contagem de pontos
            </h2>
            <p className="text-xs text-slate-400">
              {tied
                ? "Empate no topo: vence quem tem o artefato mais valioso."
                : "A soma de cada coluna é a pontuação final. Eliminado não pontua."}
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {ranked.map((p) => (
              <ScoreSheet key={p.id} player={p} winner={p === winner} />
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-slate-900/70 p-4 shadow-xl ring-1 ring-white/10">
          <h2 className="mb-2 text-sm font-semibold text-slate-300">Eventos</h2>
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm text-slate-400">
            {[...snapshot.log].reverse().map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>

        <button
          onClick={onLeave}
          className="w-full rounded-xl bg-slate-700 px-4 py-3 text-base font-semibold active:scale-[0.98]"
        >
          Sair da sala
        </button>
      </div>
    </main>
  );
}
