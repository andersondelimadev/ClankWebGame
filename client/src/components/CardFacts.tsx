import type { CardDefinition, CardKind } from "@clank/engine";
import { Icon } from "./Icon";

const KIND_LABELS: Record<CardKind, string> = {
  starting: "Carta inicial",
  dungeon: "Carta da Masmorra",
  monster: "Monstro",
  item: "Item",
  device: "Dispositivo",
};

function kindOf(card: CardDefinition): string {
  const traits = [card.isCompanion && "Companheiro", card.isGem && "Gema", card.isDanger && "Perigo"];
  const found = traits.filter(Boolean);
  // "Item" é o tipo genérico: com um traço mais específico, ele só atrapalha.
  return (card.kind === "item" && found.length > 0 ? found : [KIND_LABELS[card.kind], ...found]).join(" · ");
}

/** O que a carta é e faz, em português. Usado no painel do mouse e na tela de detalhes. */
export function CardFacts({ card }: { card: CardDefinition }) {
  const isMonster = card.kind === "monster";
  const cost = (isMonster ? card.swordCost : card.skillCost) ?? 0;
  return (
    <div className="flex flex-col gap-2.5 text-left">
      <div>
        <p className="text-xl font-bold leading-tight text-slate-50">{card.nomePt}</p>
        <p className="text-xs text-slate-400">{card.name}</p>
      </div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">{kindOf(card)}</p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-amber-300">
        {card.kind !== "starting" && (
          <span className="flex items-center gap-1.5">
            <Icon name={isMonster ? "swords" : "skill"} className="h-5 w-5" />
            {isMonster ? `${cost} Espadas para vencer` : `${cost} de Habilidade para adquirir`}
          </span>
        )}
        {card.points ? (
          <span className="flex items-center gap-1.5">
            <Icon name="star" className="h-5 w-5" />
            {card.points} {card.points === 1 ? "ponto" : "pontos"} no fim
          </span>
        ) : null}
      </p>
      <p className="border-t border-white/10 pt-2.5 text-[15px] leading-relaxed text-slate-100">{card.descriptionPt}</p>
    </div>
  );
}
