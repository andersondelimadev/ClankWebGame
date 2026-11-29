import { motion } from "framer-motion";
import { BOARD, type PickTarget } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import { cardName } from "../lib/cardName";
import type { PendingPickSnapshot } from "../net/snapshot";

interface Drawing {
  /** Nome para o botão (e para quem usa leitor de tela). */
  label: string;
  /** Onde a coisa está. */
  place: string;
  cardId?: string;
}

const ZONES = { playedThisTurn: "área de jogo", discardPile: "descarte" } as const;

/** Um tipo novo de alvo só compila depois de dizer como aparece. */
const DRAW: { [Kind in PickTarget["kind"]]: (target: Extract<PickTarget, { kind: Kind }>) => Drawing } = {
  ownCard: ({ cardId, zone }) => ({ label: cardName(cardId), place: ZONES[zone], cardId }),
  rowSlot: ({ cardId }) => ({ label: cardName(cardId), place: "Masmorra", cardId }),
  room: ({ roomId }) => ({ label: BOARD.rooms[roomId]?.name ?? roomId, place: "sala vizinha" }),
};

/** Overlay bloqueante: uma carta pede que o jogador aponte um alvo. */
export function PickModal({ pending, onPick }: { pending: PendingPickSnapshot; onPick: (index: number) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${pending.cardName}: ${pending.prompt}`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-slate-900 p-5 shadow-2xl ring-1 ring-white/10"
      >
        <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">{pending.cardName}</p>
        <p className="mb-4 text-lg font-bold text-slate-100">{pending.prompt}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {pending.targets.map((target, index) => {
            const { label, place, cardId } = (DRAW[target.kind] as (t: PickTarget) => Drawing)(target);
            const image = cardId ? cardImageUrl(cardId) : undefined;
            return (
              <button
                key={index}
                onClick={() => onPick(index)}
                aria-label={`${label} (${place})`}
                className="flex w-24 flex-col items-center gap-1 rounded-lg bg-slate-800 p-1.5 ring-1 ring-slate-700 hover:ring-2 hover:ring-amber-400 active:scale-95"
              >
                {image ? (
                  <img src={image} alt="" className="h-28 w-auto rounded" />
                ) : (
                  <span className="flex min-h-12 items-center text-center text-xs font-bold text-slate-100">{label}</span>
                )}
                <span className="text-[10px] uppercase text-slate-400">{place}</span>
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
