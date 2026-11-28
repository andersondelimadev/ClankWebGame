/** O que está animando agora. Cada efeito sai sozinho; nada aqui segura uma jogada. */
import { create } from "zustand";
import type { Badge, DragonScene, EffectPlan } from "./effectRules";
import type { Narration } from "./narration";

/** Os mesmos tempos das animações em index.css. */
export const BADGE_MS = 2600;
export const DRAGON_SCENE_MS = 2600;
const HURT_MS = 700;

export type LiveBadge = Badge & { id: number };

interface EffectsState {
  badges: LiveBadge[];
  scene: (DragonScene & { id: number }) | null;
  /** Muda a cada golpe sofrido por quem está vendo; `null` fora dele. */
  hurtId: number | null;
  /** A última jogada de um bot; fica até a próxima, para dar tempo de ler. */
  narration: (Narration & { id: number }) | null;
}

const idle: EffectsState = { badges: [], scene: null, hurtId: null, narration: null };

export const useEffects = create<EffectsState>()(() => idle);
const set = useEffects.setState;

let nextId = 0;
/** O que espera a cena do dragão acabar (os avisos, para não cobri-la). */
let waiting: (() => void)[] = [];

function releaseWaiting() {
  const ready = waiting;
  waiting = [];
  for (const run of ready) run();
}

/** Encerra a cena. Com `id`, só se ela ainda for a mesma (um tempo antigo não corta a nova). */
export function dismissScene(id?: number) {
  const { scene } = useEffects.getState();
  if (!scene || (id !== undefined && scene.id !== id)) return;
  set({ scene: null });
  releaseWaiting();
}

function showBadges(badges: Badge[]) {
  const live = badges.map((badge) => ({ ...badge, id: nextId++ }));
  const owners = new Set(live.map((badge) => badge.playerId));
  const ids = new Set(live.map((badge) => badge.id));
  // Notícia nova de um jogador substitui a anterior dele.
  set((s) => ({ badges: [...s.badges.filter((b) => !owners.has(b.playerId)), ...live] }));
  setTimeout(() => set((s) => ({ badges: s.badges.filter((b) => !ids.has(b.id)) })), BADGE_MS);
}

export function showNarration(narration: Narration) {
  set({ narration: { ...narration, id: nextId++ } });
}

export function playEffects(plan: EffectPlan, myId: string, reduced: boolean, afterScene: () => void) {
  showBadges(plan.badges);

  if (!reduced && plan.hurt[myId]) {
    const hurtId = nextId++;
    set({ hurtId });
    setTimeout(() => set((s) => (s.hurtId === hurtId ? { hurtId: null } : s)), HURT_MS);
  }

  if (plan.dragon && !reduced) {
    const scene = { ...plan.dragon, id: nextId++ };
    set({ scene });
    setTimeout(() => dismissScene(scene.id), DRAGON_SCENE_MS);
  }

  if (useEffects.getState().scene) waiting.push(afterScene);
  else afterScene();
}

export function clearEffects() {
  waiting = [];
  set(idle);
}
