import { motion } from "framer-motion";
import { cardImageUrl } from "../game/cardImages";
import type { CardPreview } from "../hooks/useCardPreview";
import { cardName } from "../lib/cardName";
import type { BotSpeed, PlayerSnapshot } from "../net/snapshot";
import { PaceControls } from "./PaceControls";

interface BotFeedProps {
  actor: Pick<PlayerSnapshot, "name" | "color"> | undefined;
  narration: { id?: number; text: string; cardId?: string } | null;
  speed: BotSpeed;
  /** Ausente quando esta pessoa não pode mudar o ritmo. */
  onSpeedChange?: (speed: BotSpeed) => void;
  preview: CardPreview;
}

/**
 * A última jogada de um bot, com a carta envolvida, e o controle de ritmo. Fica em uma linha
 * própria: nada por cima do mapa, e a altura mínima evita que a tela pule a cada jogada.
 */
export function BotFeed({ actor, narration, speed, onSpeedChange, preview }: BotFeedProps) {
  const cardId = narration?.cardId;
  const image = cardId ? cardImageUrl(cardId) : undefined;
  return (
    <div
      data-effect="bot-feed"
      className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-800 bg-slate-950 px-3 py-1"
    >
      <div className="flex min-w-0 flex-1 basis-52 items-center gap-2">
        {cardId && image && (
          <button
            onClick={() => preview.openDetails(cardId)}
            onMouseEnter={preview.showHover(cardId)}
            onMouseLeave={preview.hideHover}
            aria-label={`Ver a carta ${cardName(cardId)}`}
            className="shrink-0 rounded"
          >
            <img src={image} alt="" className="h-14 w-auto rounded ring-1 ring-white/20" />
          </button>
        )}
        <p aria-live="polite" className="min-w-0 text-xs text-slate-200 sm:text-sm">
          {narration ? (
            // A chave muda a cada jogada, para a frase nova entrar com animação.
            <motion.span key={narration.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="line-clamp-2">
              {actor && (
                <>
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: actor.color }} />
                  <strong>{actor.name}</strong>{" "}
                </>
              )}
              {narration.text}
            </motion.span>
          ) : (
            <span className="text-slate-400">As jogadas dos bots aparecem aqui.</span>
          )}
        </p>
      </div>
      {onSpeedChange && <PaceControls speed={speed} onChange={onSpeedChange} />}
    </div>
  );
}
