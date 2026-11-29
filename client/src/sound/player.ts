/**
 * Toca os sons pedidos. O navegador só libera áudio depois de um clique ou tecla, então o
 * contexto nasce no primeiro gesto; antes disso, nada toca e nada reclama no console.
 */
import { useSoundPreference, VOLUMES } from "./preferences";
import { RECIPES } from "./recipes";
import type { Cue } from "./soundRules";
import { synthesize } from "./synth";

let context: AudioContext | null = null;

function unlock() {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    // Navegador sem Web Audio: o jogo segue mudo.
  }
}

/** Chamar uma vez, ao abrir a página. */
export function listenForFirstGesture() {
  for (const gesture of ["pointerdown", "keydown"]) window.addEventListener(gesture, unlock, { capture: true });
}

export function playCues(cues: Cue[]) {
  const volume = VOLUMES[useSoundPreference.getState().level];
  // Aba escondida fica calada: o som sem a tela só assusta.
  if (!context || context.state !== "running" || volume === 0 || document.hidden) return;
  for (const cue of cues) synthesize(context, RECIPES[cue.sound], cue.volume * volume);
}
