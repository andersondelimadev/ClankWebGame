/** O volume dos efeitos, escolhido no jogo e lembrado no navegador. */
import { create } from "zustand";

export type SoundLevel = "normal" | "low" | "off";

export const VOLUMES: Record<SoundLevel, number> = { normal: 0.8, low: 0.3, off: 0 };
/** A ordem em que o botão alterna. */
const NEXT: Record<SoundLevel, SoundLevel> = { normal: "low", low: "off", off: "normal" };
const STORAGE_KEY = "clank_sound";

function remembered(): SoundLevel {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored && Object.hasOwn(VOLUMES, stored) ? (stored as SoundLevel) : "normal";
  } catch {
    return "normal";
  }
}

export const useSoundPreference = create<{ level: SoundLevel }>()(() => ({ level: remembered() }));

export function cycleSoundLevel() {
  const level = NEXT[useSoundPreference.getState().level];
  useSoundPreference.setState({ level });
  try {
    localStorage.setItem(STORAGE_KEY, level);
  } catch {
    // Sem armazenamento (modo privado): vale só até fechar a página.
  }
}
