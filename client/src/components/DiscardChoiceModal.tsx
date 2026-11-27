import { motion } from "framer-motion";
import { cardImageUrl } from "../game/cardImages";
import { cardName } from "../lib/cardName";
import type { PendingDiscardChoiceSnapshot } from "../net/snapshot";

/**
 * Overlay bloqueante pra "descarte uma carta pra comprar N" (ex: Sleight of Hand) —
 * CONFIRMADO no manual oficial: quem escolhe QUAL carta descartar é o jogador, não é
 * automático. Mesmo padrão do `ChoiceModal` (App.tsx), mas mostra a mão atual (a carta
 * jogada que criou o pendente já não está mais nela) em vez de opções fixas de efeito.
 */
export function DiscardChoiceModal({
  pending,
  hand,
  onDiscard,
}: {
  pending: PendingDiscardChoiceSnapshot;
  hand: string[];
  onDiscard: (cardId: string) => void;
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
        aria-label={`${pending.cardName}: descarte uma carta`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm rounded-2xl bg-slate-900 p-5 shadow-2xl ring-1 ring-white/10"
      >
        <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">{pending.cardName}</p>
        <p className="mb-4 text-lg font-bold text-slate-100">
          Descarte uma carta pra comprar {pending.drawCount}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {hand.map((cardId, i) => {
            const url = cardImageUrl(cardId);
            return (
              <button
                key={`${cardId}-${i}`}
                onClick={() => onDiscard(cardId)}
                className="group flex flex-col items-center gap-1 rounded-lg p-1 active:scale-95"
              >
                {url ? (
                  <img
                    src={url}
                    alt={cardName(cardId)}
                    className="h-28 w-auto rounded-lg ring-1 ring-slate-700 group-hover:ring-2 group-hover:ring-red-400 transition-all"
                  />
                ) : (
                  <div className="flex h-28 w-20 items-center justify-center rounded-lg bg-slate-800 p-1 text-center text-[10px] font-bold text-slate-300 ring-1 ring-slate-700 group-hover:ring-2 group-hover:ring-red-400">
                    {cardName(cardId)}
                  </div>
                )}
                <span className="text-[10px] font-bold text-red-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  Descartar
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
