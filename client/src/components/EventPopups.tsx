import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import type { EventPopup, PopupKind } from "../notices/notice";

const POPUP_STYLES: Record<PopupKind, string> = {
  dragon: "bg-red-950/95 ring-red-500/60",
  damage: "bg-red-950/95 ring-red-500/50",
  knockout: "bg-slate-950/95 ring-red-600/70",
  secret: "bg-violet-950/95 ring-violet-400/60",
  idol: "bg-amber-950/95 ring-amber-400/60",
  artifact: "bg-emerald-950/95 ring-emerald-400/60",
  heal: "bg-emerald-950/90 ring-emerald-500/50",
  escape: "bg-sky-950/95 ring-sky-400/60",
  gameEnd: "bg-amber-900/95 ring-amber-300/70",
};

/**
 * Avisos no centro da tela (pedido de playtest: "o dragão atacou" ou "achou um Segredo" só
 * no registro era fácil de não notar, principalmente no celular). A região existe mesmo
 * vazia, para leitores de tela anunciarem o que entrar nela.
 */
export function EventPopups({ popups }: { popups: EventPopup[] }) {
  return createPortal(
    <div role="status" className="pointer-events-none fixed inset-0 z-[75] flex flex-col items-center justify-center gap-2.5 px-4">
      {popups.map((p) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, scale: 0.7, y: -12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 24 }}
          className={`flex max-w-sm items-center gap-2 rounded-2xl px-4 py-2 text-center shadow-2xl ring-2 sm:gap-3 sm:px-5 sm:py-3 ${POPUP_STYLES[p.kind]}`}
        >
          <span className="shrink-0 text-xl sm:text-2xl">{p.icon}</span>
          <span className="text-xs font-bold leading-snug text-white sm:text-sm">{p.text}</span>
        </motion.div>
      ))}
    </div>,
    document.body,
  );
}
