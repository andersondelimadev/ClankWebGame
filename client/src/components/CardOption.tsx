import { getCard } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import { Icon } from "./Icon";

/**
 * Uma carta para escolher dentro de uma janela de decisão: a arte grande, o nome em português
 * e o custo à vista, para dar para decidir sem passar o mouse. O texto completo aparece ao
 * lado (`CardFacts`) enquanto a carta está em foco.
 */
export function CardOption({ cardId, place, ariaLabel, accent, onChoose, onShow }: {
  cardId: string;
  /** Onde a carta está (descarte, Masmorra...). */
  place?: string;
  ariaLabel: string;
  /** Cor do contorno ao apontar: o que acontece com a carta. */
  accent: "amber" | "red";
  onChoose: () => void;
  onShow: () => void;
}) {
  const card = getCard(cardId);
  const url = cardImageUrl(cardId);
  const isMonster = card.kind === "monster";
  const cost = card.kind === "starting" ? undefined : (isMonster ? card.swordCost : card.skillCost);
  const ring = accent === "red" ? "group-hover:ring-red-400 group-focus-visible:ring-red-400" : "group-hover:ring-amber-400 group-focus-visible:ring-amber-400";
  return (
    <button
      type="button"
      onClick={onChoose}
      onMouseEnter={onShow}
      onFocus={onShow}
      aria-label={ariaLabel}
      className="group flex flex-col items-center gap-1.5 rounded-xl bg-slate-800/60 p-1.5 text-center outline-none active:scale-95"
    >
      {url ? (
        <img src={url} alt="" className={`aspect-[2/3] w-full rounded-lg ring-1 ring-slate-600 transition-shadow group-hover:ring-2 group-focus-visible:ring-2 ${ring}`} />
      ) : (
        <span className="flex aspect-[2/3] w-full items-center justify-center rounded-lg bg-slate-700 p-1 text-xs font-bold">{card.nomePt}</span>
      )}
      <span className="text-xs font-bold leading-tight text-slate-100">{card.nomePt}</span>
      <span className="flex items-center gap-2 text-[11px] text-slate-400">
        {cost !== undefined && (
          <span className="flex items-center gap-0.5 font-semibold text-amber-300">
            {cost}
            <Icon name={isMonster ? "swords" : "skill"} label={isMonster ? "Espadas" : "Habilidade"} className="h-3.5 w-3.5" />
          </span>
        )}
        {place && <span className="uppercase tracking-wide">{place}</span>}
      </span>
    </button>
  );
}
