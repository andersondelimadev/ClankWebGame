import { useState } from "react";
import type { BotLevel, WatchOptions } from "../net/snapshot";
import { Icon } from "./Icon";

type BotCount = NonNullable<WatchOptions["botCount"]>;

const BOT_COUNTS: BotCount[] = [2, 3, 4];

const LEVELS: { value: BotLevel; label: string; hint: string }[] = [
  { value: "cautious", label: "Cauteloso", hint: "Pega um artefato e foge cedo." },
  { value: "bold", label: "Ousado", hint: "Arrisca mais em busca de pontos." },
  { value: "mixed", label: "Misto", hint: "Cautelosos contra ousados." },
];

interface ChoiceProps<Value extends string | number> {
  legend: string;
  name: string;
  options: { value: Value; label: string }[];
  selected: Value;
  onSelect: (value: Value) => void;
}

/** Botões de escolha única feitos com `radio` nativo: setas e leitor de tela já funcionam. */
function Choice<Value extends string | number>({ legend, name, options, selected, onSelect }: ChoiceProps<Value>) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">{legend}</legend>
      <div className="grid grid-cols-3 gap-1.5">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              checked={selected === option.value}
              onChange={() => onSelect(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center justify-center rounded-xl bg-slate-800/90 px-2 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 peer-checked:bg-amber-400 peer-checked:text-slate-950 peer-checked:ring-amber-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-amber-200">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function WatchBotsPanel({ disabled, onWatch }: { disabled: boolean; onWatch: (options: WatchOptions) => void }) {
  const [botCount, setBotCount] = useState<BotCount>(2);
  const [level, setLevel] = useState<BotLevel>("mixed");
  const hint = LEVELS.find((option) => option.value === level)!.hint;

  return (
    <section aria-labelledby="watch-title" className="space-y-3 rounded-2xl bg-slate-900/70 p-4 ring-1 ring-white/10 backdrop-blur">
      <h2 id="watch-title" className="text-base font-bold text-slate-100">
        Só quer ver uma partida?
      </h2>

      <Choice
        legend="Quantos bots"
        name="bot-count"
        options={BOT_COUNTS.map((count) => ({ value: count, label: `${count} bots` }))}
        selected={botCount}
        onSelect={setBotCount}
      />
      <Choice legend="Estilo de jogo" name="bot-level" options={LEVELS} selected={level} onSelect={setLevel} />
      <p aria-live="polite" className="text-xs text-slate-400">
        {hint}
      </p>

      <button
        type="button"
        onClick={() => onWatch({ botCount, level })}
        disabled={disabled}
        className="w-full rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-amber-200 ring-1 ring-amber-400/50 transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 active:scale-[0.98] disabled:opacity-50"
      >
        <Icon name="eye" className="mr-1.5 h-5 w-5" />
        Assistir {botCount} bots jogando
      </button>
    </section>
  );
}
