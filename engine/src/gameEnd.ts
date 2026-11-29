/** Quando a partida termina e quem venceu. */
import type { Journal } from "./journal.js";
import { computeFinalScores, pickWinner } from "./scoring.js";
import type { GameState } from "./state.js";

/** A partida termina quando todo mundo saiu da masmorra ou foi nocauteado. */
export function finishIfOver(state: GameState, journal: Journal) {
  if (state.phase === "ended") return;
  if (!state.players.every((p) => p.knockedOut || p.hasLeftDungeon)) return;

  state.phase = "ended";
  const scores = computeFinalScores(state.players);
  state.finalScores = scores;

  const winner = pickWinner(state.players, scores);
  journal.log(
    winner
      ? `A partida terminou! ${winner.name} venceu com ${scores[winner.id]} pontos.`
      : "A partida terminou: ninguém escapou do dragão.",
  );
  journal.emit({ type: "gameEnded", winnerId: winner?.id ?? null, scores: { ...scores } });
}
