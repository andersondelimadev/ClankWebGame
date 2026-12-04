import type { ScoreKind, ScoreLine } from "@clank/engine";
import type { IconName } from "../game/iconNames";
import type { PlayerSnapshot } from "../net/snapshot";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

const KIND_ICONS: Record<ScoreKind, IconName> = {
  artifact: "artifact",
  idol: "monkey",
  crown: "star",
  market: "bag",
  secret: "secret",
  gold: "gold",
  card: "cards",
  mastery: "escape",
  other: "star",
};

const OUTCOME_TEXT: Record<PlayerSnapshot["outcome"], string> = {
  escaped: "Escapou da masmorra com um artefato.",
  rescued: "Foi nocauteado, mas saiu das Profundezas com um artefato: os aldeões o resgataram e os pontos contam.",
  eliminated: "Eliminado: não pegou artefato ou ficou nas Profundezas. Não pontua e não pode vencer.",
  inDungeon: "",
  "": "",
};

/** A contagem de pontos de um jogador: de onde veio cada ponto, e a soma. */
export function ScoreSheet({ player, winner }: { player: PlayerSnapshot; winner: boolean }) {
  return (
    <article
      aria-label={`Contagem de pontos de ${player.name}`}
      className={`flex flex-col gap-3 rounded-2xl bg-slate-900/70 p-4 ring-1 ${winner ? "ring-amber-400/70" : "ring-white/10"}`}
    >
      <header className="flex items-center gap-2">
        <Avatar name={player.name} color={player.color} />
        <h3 className="flex-1 truncate font-semibold">{player.name}</h3>
        {winner && <Icon name="trophy" label="Vencedor" className="h-6 w-6" />}
      </header>
      <p className="text-xs leading-snug text-slate-400">{OUTCOME_TEXT[player.outcome]}</p>
      {player.score.length > 0 && (
        <ul className="flex flex-col divide-y divide-slate-800 text-sm">
          {player.score.map((line, i) => (
            <Line key={`${line.kind}-${i}`} line={line} />
          ))}
        </ul>
      )}
      <p className="flex items-baseline justify-between border-t border-slate-700 pt-2 font-mono">
        <span className="font-sans text-sm font-semibold text-slate-300">Total</span>
        <span className="text-xl font-bold text-amber-300">{player.finalScore} pts</span>
      </p>
    </article>
  );
}

function Line({ line }: { line: ScoreLine }) {
  return (
    <li className="flex items-start gap-2 py-1.5">
      <Icon name={KIND_ICONS[line.kind]} className="mt-0.5 h-5 w-5" />
      <span className="min-w-0 flex-1">
        {line.label}
        {line.detail && <span className="block text-xs text-slate-400">{line.detail}</span>}
      </span>
      <span className="font-mono font-semibold text-slate-100">{line.points > 0 ? `+${line.points}` : line.points}</span>
    </li>
  );
}
