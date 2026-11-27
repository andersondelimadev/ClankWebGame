/** "Reduzir animações": escolha feita no jogo (lembrada no navegador) ou no sistema. */
import { create } from "zustand";

const STORAGE_KEY = "clank_reduced_effects";

function remembered(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** O CSS das animações consulta este atributo (ver index.css). */
function mark(reduced: boolean) {
  document.documentElement.toggleAttribute("data-reduced-effects", reduced);
}

export const useEffectsPreference = create<{ reduced: boolean }>()(() => ({ reduced: remembered() }));
mark(remembered());

export function toggleReducedEffects() {
  const reduced = !useEffectsPreference.getState().reduced;
  useEffectsPreference.setState({ reduced });
  mark(reduced);
  try {
    localStorage.setItem(STORAGE_KEY, reduced ? "1" : "0");
  } catch {
    // Sem armazenamento (modo privado): vale só até fechar a página.
  }
}

export function prefersReducedEffects(): boolean {
  return useEffectsPreference.getState().reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
