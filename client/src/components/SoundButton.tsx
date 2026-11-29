import type { IconName } from "../game/iconNames";
import type { SoundLevel } from "../sound/preferences";
import { Icon } from "./Icon";

const LOOKS: Record<SoundLevel, { icon: IconName; text: string }> = {
  normal: { icon: "soundOn", text: "Som: normal" },
  low: { icon: "soundLow", text: "Som: baixo" },
  off: { icon: "soundOff", text: "Som: desligado" },
};

/** Um botão só, que alterna entre normal, baixo e desligado. */
export function SoundButton({ level, onClick, className }: { level: SoundLevel; onClick: () => void; className: string }) {
  const { icon, text } = LOOKS[level];
  return (
    <button type="button" onClick={onClick} aria-label={text} title={text} className={className}>
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );
}
