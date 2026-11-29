import { motion } from "framer-motion";
import { choiceTokenImageUrl } from "../game/tokenImages";
import type { ChoiceIcon, PendingChoiceSnapshot } from "../net/snapshot";
import type { IconName } from "../game/iconNames";
import { Icon } from "./Icon";

const CHOICE_ICONS: Record<ChoiceIcon, IconName> = {
  skill: "skill",
  swords: "swords",
  boots: "boots",
  gold: "gold",
  clank: "clank",
  heal: "heart",
  drawCards: "cards",
  dragon: "dragon",
  trash: "discard",
  tome: "tome",
  teleport: "teleport",
  secret: "secret",
};

/**
 * Overlay bloqueante pra escolhas "X -OU- Y" (ex: Shrine "USE: $1 -OU- cura 1") — o
 * jogador precisa escolher uma opção antes de fazer qualquer outra ação (o motor já
 * bloqueia isso do lado do servidor; este modal só torna a escolha visível/clicável).
 */
export function ChoiceModal({
  choice,
  onChoose,
}: {
  choice: PendingChoiceSnapshot;
  onChoose: (optionIndex: number) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${choice.cardName}: escolha um efeito`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm rounded-2xl bg-slate-900 p-5 shadow-2xl ring-1 ring-white/10"
      >
        <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">{choice.cardName}</p>
        <p className="mb-4 text-lg font-bold text-slate-100">Escolha um efeito</p>
        <div className="flex flex-col gap-2">
          {choice.options.map((option, i) => (
            <button
              key={i}
              onClick={() => onChoose(i)}
              disabled={option.unavailable !== undefined}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-800 px-4 py-3 text-left active:scale-[0.98] active:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                {choiceTokenImageUrl(option.icon, option.amount ?? 0) ? (
                  <img
                    src={choiceTokenImageUrl(option.icon, option.amount ?? 0)}
                    alt=""
                    className="h-8 w-8 shrink-0 object-contain"
                  />
                ) : (
                  <Icon name={CHOICE_ICONS[option.icon]} className="h-8 w-8" />
                )}
                <span>
                  {option.label}
                  {option.unavailable && <span className="block text-xs font-normal text-red-300">{option.unavailable}</span>}
                </span>
              </span>
              {option.amount !== undefined && (
                <span className="text-lg font-bold text-amber-400">
                  {option.amount > 0 ? `+${option.amount}` : option.amount}
                </span>
              )}
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
