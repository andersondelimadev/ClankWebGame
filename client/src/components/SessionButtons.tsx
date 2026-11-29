/**
 * Abandonar a partida, som, reduzir animações e abrir a ajuda. Em tela larga ficam no pé da barra esquerda; no
 * celular, no fim da página.
 */
import type { SoundLevel } from "../sound/preferences";
import { Icon } from "./Icon";
import { SoundButton } from "./SoundButton";

const STYLES = {
  sidebar: {
    box: "hidden border-t border-slate-800 bg-slate-950/50 p-3 md:flex md:gap-2",
    leave:
      "flex-1 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 active:bg-slate-700 transition-colors",
    help: "rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-slate-400 hover:text-slate-200 active:bg-slate-700 transition-colors",
  },
  bottom: {
    box: "mt-1 flex gap-2 md:hidden",
    leave: "flex-1 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-400 active:bg-slate-700",
    help: "rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-slate-400 active:bg-slate-700",
  },
};

export function SessionButtons({
  placement,
  onLeave,
  onHelp,
  reducedEffects,
  onToggleEffects,
  soundLevel,
  onToggleSound,
}: {
  placement: keyof typeof STYLES;
  onLeave: () => void;
  onHelp: () => void;
  reducedEffects: boolean;
  onToggleEffects: () => void;
  soundLevel: SoundLevel;
  onToggleSound: () => void;
}) {
  const style = STYLES[placement];
  return (
    <div className={style.box}>
      <button onClick={onLeave} className={style.leave}>
        Abandonar Partida
      </button>
      <SoundButton level={soundLevel} onClick={onToggleSound} className={style.help} />
      <button
        onClick={onToggleEffects}
        aria-label="Reduzir animações"
        aria-pressed={reducedEffects}
        title={reducedEffects ? "Animações reduzidas" : "Animações completas"}
        className={`${style.help} ${reducedEffects ? "opacity-50" : ""}`}
      >
        <Icon name="effects" className="h-4 w-4" />
      </button>
      <button onClick={onHelp} aria-label="Ajuda / tutorial" title="Como jogar" className={style.help}>
        ?
      </button>
    </div>
  );
}
