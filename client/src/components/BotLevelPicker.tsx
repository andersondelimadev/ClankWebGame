import type { BotLevel } from "../net/snapshot";

const LEVELS: { level: BotLevel; text: string; hint: string }[] = [
  { level: "cautious", text: "Cauteloso", hint: "Pega o artefato mais perto e foge cedo" },
  { level: "bold", text: "Ousado", hint: "Vai atrás dos artefatos valiosos" },
  { level: "mixed", text: "Misto", hint: "Os dois jeitos, alternados" },
];

/** O nível dos bots da sala. O botão apertado é o que vale agora. */
export function BotLevelPicker({ level, onChange }: { level: BotLevel; onChange: (level: BotLevel) => void }) {
  return (
    <div className="mt-3">
      <p id="bot-level" className="mb-1 text-xs text-slate-400">
        Nível dos bots: {LEVELS.find((option) => option.level === level)?.hint}
      </p>
      <div role="group" aria-labelledby="bot-level" className="grid grid-cols-3 gap-2">
        {LEVELS.map((option) => (
          <button
            key={option.level}
            onClick={() => onChange(option.level)}
            aria-pressed={option.level === level}
            className="min-h-11 rounded-lg bg-slate-800 px-2 text-sm font-semibold text-slate-300 active:scale-95 aria-pressed:bg-amber-500 aria-pressed:text-amber-950"
          >
            {option.text}
          </button>
        ))}
      </div>
    </div>
  );
}
