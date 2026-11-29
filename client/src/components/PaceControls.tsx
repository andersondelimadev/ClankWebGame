import type { ReactNode } from "react";
import type { BotSpeed } from "../net/snapshot";
import { Icon } from "./Icon";

const OPTIONS: { speed: BotSpeed; text: ReactNode; label: string }[] = [
  { speed: "paused", text: <Icon name="pause" className="h-3.5 w-3.5" />, label: "Pausar os bots" },
  { speed: "slow", text: "Lento", label: "Bots lentos" },
  { speed: "normal", text: "Normal", label: "Bots no ritmo normal" },
  { speed: "fast", text: "Rápido", label: "Bots rápidos" },
];

/** O ritmo em que os bots jogam. O botão apertado é o que vale agora. */
export function PaceControls({ speed, onChange }: { speed: BotSpeed; onChange: (speed: BotSpeed) => void }) {
  return (
    <div role="group" aria-label="Velocidade dos bots" className="flex shrink-0 gap-1">
      {OPTIONS.map((option) => (
        <button
          key={option.speed}
          onClick={() => onChange(option.speed)}
          aria-label={option.label}
          aria-pressed={option.speed === speed}
          className="min-h-9 min-w-9 rounded-lg bg-slate-800 px-2 text-[11px] font-semibold text-slate-300 active:scale-95 aria-pressed:bg-amber-500 aria-pressed:text-amber-950"
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}
