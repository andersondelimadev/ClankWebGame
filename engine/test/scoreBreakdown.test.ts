/** A contagem de pontos, linha por linha: a soma tem de ser a pontuação final, sempre. */
import { describe, expect, it } from "vitest";
import { GameEngine } from "../src/game.js";
import { computeFinalScores, scoreBreakdown, type ScoreLine } from "../src/scoring.js";
import type { PlayerState } from "../src/types.js";

function player(overrides: Partial<PlayerState>): PlayerState {
  const game = new GameEngine([{ id: "a", name: "Ana" }, { id: "b", name: "Bia" }], () => 0.5);
  return Object.assign(game.state.players[0], overrides);
}

const total = (lines: ScoreLine[]) => lines.reduce((sum, line) => sum + line.points, 0);
const line = (lines: ScoreLine[], label: RegExp) => lines.find((l) => label.test(l.label));

describe("contagem de pontos", () => {
  it("mostra de onde vem cada ponto de quem escapou", () => {
    const ana = player({
      hasLeftDungeon: true,
      artifactsCarried: 1,
      artifactPoints: 10,
      monkeyIdolsHeld: ["Macaco Surdo"],
      hasBackpack: true,
      crowns: 1,
      // 10 do artefato + 5 do ídolo + 5 da Mochila + 9 da Coroa.
      points: 29,
      gold: 7,
    });
    const lines = scoreBreakdown(ana);
    expect(lines.map((l) => [l.kind, l.points])).toEqual([
      ["artifact", 10],
      ["idol", 5],
      ["market", 5],
      ["crown", 9],
      ["gold", 7],
      ["mastery", 20],
    ]);
    expect(total(lines)).toBe(56);
    expect(computeFinalScores([ana]).a).toBe(56);
  });

  it("quem foi eliminado não conta nada", () => {
    const ana = player({ knockedOut: true, artifactsCarried: 0, points: 10, gold: 9 });
    expect(scoreBreakdown(ana)).toEqual([]);
    expect(computeFinalScores([ana]).a).toBe(0);
  });

  it("junta as cópias de uma carta e diz quanto cada uma vale", () => {
    const ana = player({ hasLeftDungeon: true, artifactsCarried: 1, drawPile: ["gem-collector", "gem-collector"], hand: [], discardPile: [] });
    const gems = line(scoreBreakdown(ana), /Colecionador de Gemas ×2/);
    expect(gems).toMatchObject({ kind: "card", points: 4 });
  });

  it("explica o bônus de uma carta que depende da Maestria", () => {
    const ana = player({ hasLeftDungeon: true, artifactsCarried: 1, drawPile: ["dragons-eye"], hand: [], discardPile: [] });
    const eye = scoreBreakdown(ana).find((l) => l.kind === "card")!;
    expect(eye.points).toBeGreaterThanOrEqual(10);
    expect(eye.detail).toMatch(/\+10 porque/);
  });

  it("explica a carta que vale por quantidade de Ouro", () => {
    const ana = player({ hasLeftDungeon: true, artifactsCarried: 1, gold: 12, drawPile: ["the-duke"], hand: [], discardPile: [] });
    const duke = scoreBreakdown(ana).find((l) => l.kind === "card" && /Duque/.test(l.label))!;
    expect(duke.detail).toMatch(/1 a cada 5 de Ouro/);
    expect(computeFinalScores([ana]).a).toBe(total(scoreBreakdown(ana)));
  });

  it("não inventa linhas vazias", () => {
    const ana = player({ hasLeftDungeon: true, artifactsCarried: 1, points: 0, gold: 0 });
    expect(scoreBreakdown(ana).every((l) => l.points !== 0)).toBe(true);
  });
});
