import { useState } from "react";
import { motion } from "framer-motion";
import { BOARD, getCard, type PickTarget } from "@clank/engine";
import { cardName } from "../lib/cardName";
import type { PendingPickSnapshot } from "../net/snapshot";
import { CardFacts } from "./CardFacts";
import { CardOption } from "./CardOption";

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
  const drawings = pending.targets.map((target) => (DRAW[target.kind] as (t: PickTarget) => Drawing)(target));
  const [shown, setShown] = useState(0);
  const focus = drawings[shown];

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
        className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-slate-900 p-5 shadow-2xl ring-1 ring-white/10"
      >
        <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">{pending.cardName}</p>
        <p className="mb-4 text-lg font-bold text-slate-100">{pending.prompt}</p>
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="grid flex-1 grid-cols-2 content-start gap-2 sm:grid-cols-3">
            {drawings.map(({ label, place, cardId }, index) =>
              cardId ? (
                <CardOption
                  key={index}
                  cardId={cardId}
                  place={place}
                  ariaLabel={`${label} (${place})`}
                  accent="amber"
                  onChoose={() => onPick(index)}
                  onShow={() => setShown(index)}
                />
              ) : (
                <button
                  key={index}
                  type="button"
                  onClick={() => onPick(index)}
                  onMouseEnter={() => setShown(index)}
                  onFocus={() => setShown(index)}
                  aria-label={`${label} (${place})`}
                  className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl bg-slate-800 p-2 text-center ring-1 ring-slate-700 hover:ring-2 hover:ring-amber-400 active:scale-95"
                >
                  <span className="text-sm font-bold text-slate-100">{label}</span>
                  <span className="text-[11px] uppercase text-slate-400">{place}</span>
                </button>
              ),
            )}
          </div>
          <aside aria-live="polite" className="rounded-xl bg-slate-950/60 p-4 md:w-72 md:shrink-0">
            {focus?.cardId ? <CardFacts card={getCard(focus.cardId)} /> : <p className="text-sm text-slate-300">{focus?.label}</p>}
          </aside>
        </div>
      </motion.div>
    </motion.div>
  );
}
