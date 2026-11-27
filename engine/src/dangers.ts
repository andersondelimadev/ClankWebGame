/**
 * Tudo que fere um jogador: dano, nocaute, ataque do dragão e contagem regressiva. As
 * regras do saco e da trilha estão em `dragon.ts` e `countdown.ts`; aqui elas viram
 * consequências na partida.
 */
import { advanceCountdown, startCountdown } from "./countdown.js";
import type { Rng } from "./deck.js";
import { cubesPerAttack, drawCubes } from "./dragon.js";
import { countDangerCards } from "./dungeonRow.js";
import type { DamageSource } from "./events.js";
import { finishIfOver } from "./gameEnd.js";
import type { Journal } from "./journal.js";
import type { GameState } from "./state.js";
import { COUNTDOWN_TRACK_SIZE, HEALTH_TRACK_SIZE, type PlayerState } from "./types.js";

export class Dangers {
  private readonly state: GameState;
  private readonly rng: Rng;
  private readonly journal: Journal;

  constructor(state: GameState, rng: Rng, journal: Journal) {
    this.state = state;
    this.rng = rng;
    this.journal = journal;
  }

  damage(player: PlayerState, amount: number, source: DamageSource) {
    const before = player.damage;
    player.damage = Math.min(HEALTH_TRACK_SIZE, player.damage + amount);
    if (player.damage > before) {
      this.journal.emit({ type: "playerDamaged", playerId: player.id, amount: player.damage - before, source });
    }
    if (player.damage >= HEALTH_TRACK_SIZE && !player.knockedOut) {
      player.knockedOut = true;
      this.journal.log(`${player.name} foi nocauteado!`);
      this.journal.emit({ type: "playerKnockedOut", playerId: player.id });
      this.startCountdownIfNeeded(player);
    }
  }

  /** O primeiro a sair ou cair passa a andar na Trilha de Contagem Regressiva. */
  startCountdownIfNeeded(player: PlayerState) {
    if (!startCountdown(this.state, player.id)) return;
    this.journal.log(`${player.name} foi o primeiro a sair da masmorra ou ser nocauteado — a Trilha de Contagem Regressiva começou.`);
    this.journal.emit({ type: "countdownAdvanced", playerId: player.id, space: this.state.countdownTrack });
  }

  /**
   * Um ataque: o dragão sorteia e cada cubo de jogador vira 1 de dano. Soma `extraCubes`
   * (Contagem Regressiva) e +1 por carta com PERIGO na Dungeon Row.
   */
  dragonAttack(extraCubes = 0) {
    const drawCount = cubesPerAttack(this.state.dragon, extraCubes + countDangerCards(this.state.dungeonRow));
    if (drawCount === 0) return;

    const cubes = drawCubes(this.state.dragon, this.state.players, drawCount, this.rng);
    this.journal.emit({ type: "dragonAttacked", cubes });

    const damagedNames: string[] = [];
    for (const ownerId of cubes) {
      const player = this.state.players.find((p) => p.id === ownerId);
      // CONFIRMADO no manual oficial: jogador que já saiu da masmorra ou foi nocauteado
      // é tratado como cubo preto se seu cubo for sorteado — sem dano.
      if (!player || player.hasLeftDungeon || player.knockedOut) continue;
      this.damage(player, 1, "dragon");
      damagedNames.push(player.name);
    }

    const blackDrawn = cubes.filter((owner) => owner === null).length;
    this.journal.log(
      `O dragão atacou! ${drawCount} cubo(s) sorteado(s): ${damagedNames.length > 0 ? damagedNames.join(", ") + " levou(aram) dano" : "nenhum jogador atingido"}${blackDrawn > 0 ? ` (${blackDrawn} preto(s))` : ""}.`,
    );

    finishIfOver(this.state, this.journal);
  }

  /**
   * Turno de quem anda na Contagem Regressiva (regra oficial: "on that player's next
   * turn, instead of taking a normal turn...").
   */
  countdownTurn(player: PlayerState) {
    const { space, effect } = advanceCountdown(this.state);
    this.journal.emit({ type: "countdownAdvanced", playerId: player.id, space });
    if (effect.kind === "attack") {
      this.journal.log(
        `${player.name} anda na Trilha de Contagem Regressiva pra casa ${space}/${COUNTDOWN_TRACK_SIZE} — ataque instantâneo do dragão (+${effect.extraCubes} cubo(s) extra)!`,
      );
      this.dragonAttack(effect.extraCubes);
    } else if (effect.kind === "collapse") {
      for (const p of this.state.players) {
        if (!p.knockedOut && !p.hasLeftDungeon) this.damage(p, HEALTH_TRACK_SIZE, "countdown");
      }
      this.journal.log("A Trilha de Contagem Regressiva chegou ao fim — o dragão acordou de vez! Quem ainda estava na masmorra foi nocauteado.");
    }
    finishIfOver(this.state, this.journal);
  }
}
