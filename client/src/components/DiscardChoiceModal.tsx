import { useState } from "react";
import { motion } from "framer-motion";
import { getCard } from "@clank/engine";
import { cardName } from "../lib/cardName";
import type { PendingDiscardChoiceSnapshot } from "../net/snapshot";
import { CardFacts } from "./CardFacts";
import { CardOption } from "./CardOption";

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
  const [shown, setShown] = useState(0);
  const focus = hand[shown];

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
        className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-slate-900 p-5 shadow-2xl ring-1 ring-white/10"
      >
        <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">{pending.cardName}</p>
        <p className="mb-4 text-lg font-bold text-slate-100">{pending.prompt}</p>
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="grid flex-1 grid-cols-2 content-start gap-2 sm:grid-cols-3">
            {hand.map((cardId, i) => (
              <CardOption
                key={`${cardId}-${i}`}
                cardId={cardId}
                place="descartar"
                ariaLabel={`Descartar ${cardName(cardId)}`}
                accent="red"
                onChoose={() => onDiscard(cardId)}
                onShow={() => setShown(i)}
              />
            ))}
          </div>
          {focus && (
            <aside aria-live="polite" className="rounded-xl bg-slate-950/60 p-4 md:w-72 md:shrink-0">
              <CardFacts card={getCard(focus)} />
            </aside>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
