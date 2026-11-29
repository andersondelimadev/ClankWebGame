import { useEffect } from "react";
import type { DragonScene as Scene } from "../effects/effectRules";
import type { PlayerSnapshot } from "../net/snapshot";
import { Icon } from "./Icon";

/** Tempo total para os cubos caírem, por mais que sejam. */
const CUBE_REVEAL_MS = 1400;
const MAX_CUBE_GAP_MS = 120;

type Seat = Pick<PlayerSnapshot, "id" | "name" | "color">;

/**
 * O ataque do dragão: ele surge, os cubos sorteados caem um a um (na cor do dono; preto é
 * do dragão) e aparece quem se feriu. Não recebe cliques: o jogo continua por baixo, e
 * qualquer toque ou Esc encerra a cena.
 */
export function DragonScene({ scene, players, myId, onDismiss }: {
  scene: Scene;
  players: Seat[];
  myId: string;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onDismiss();
    window.addEventListener("pointerdown", onDismiss);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDismiss);
      window.removeEventListener("keydown", onKey);
    };
  }, [onDismiss]);

  const seat = (id: string) => players.find((p) => p.id === id);
  const gap = Math.min(MAX_CUBE_GAP_MS, CUBE_REVEAL_MS / Math.max(1, scene.cubes.length));
  const victims = Object.entries(scene.damage);

  return (
    <div
      role="region"
      aria-label="Ataque do dragão"
      aria-live="assertive"
      className="effect-scene pointer-events-none fixed inset-0 z-[72] flex flex-col items-center justify-center gap-3 px-4 text-center"
    >
      <span aria-hidden="true" className="effect-dragon">
        <Icon name="dragon" className="h-28 w-28 sm:h-36 sm:w-36" />
      </span>
      <p className="text-2xl font-black uppercase tracking-widest text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
        {scene.attacks > 1 ? `O dragão atacou ${scene.attacks} vezes!` : "O dragão atacou!"}
      </p>

      <ul aria-label={`${scene.cubes.length} cubo(s) sorteado(s)`} className="flex max-w-md flex-wrap justify-center gap-1.5">
        {scene.cubes.map((owner, i) => (
          <li
            key={i}
            title={owner === null ? "Cubo do dragão" : `Cubo de ${seat(owner)?.name ?? "?"}`}
            className="effect-cube h-6 w-6 rounded-md shadow-lg ring-2 ring-white/30"
            style={{
              backgroundColor: owner === null ? "#020617" : (seat(owner)?.color ?? "#64748b"),
              animationDelay: `${250 + i * gap}ms`,
            }}
          />
        ))}
      </ul>

      <ul className="space-y-1 text-base font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
        {victims.length === 0 && <li className="text-slate-200">Ninguém foi atingido.</li>}
        {victims.map(([id, amount]) => (
          <li key={id} className={id === myId ? "text-xl text-red-300" : "text-slate-100"}>
            {id === myId ? `Você perdeu ${amount} de vida` : `${seat(id)?.name ?? "?"} perdeu ${amount} de vida`}
          </li>
        ))}
      </ul>

      <p className="text-xs text-slate-300">Toque ou aperte Esc para pular</p>
    </div>
  );
}
