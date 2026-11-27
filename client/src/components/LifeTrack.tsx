import { HEALTH_TRACK_SIZE } from "@clank/engine";

/**
 * Trilha de vida em pips (pedido de playtest: "colocar cubos coloridos... vida em
 * pips") — em vez de só o número, mostra os HEALTH_TRACK_SIZE espaços da trilha real,
 * preenchidos (vida restante) ou vazios/escuros (dano já sofrido).
 */
export function LifeTrack({ damage }: { damage: number }) {
  return (
    <div className="flex items-center gap-[2px]" title={`Vida: ${HEALTH_TRACK_SIZE - damage}/${HEALTH_TRACK_SIZE}`}>
      {Array.from({ length: HEALTH_TRACK_SIZE }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 w-1.5 rounded-sm ${i < HEALTH_TRACK_SIZE - damage ? "bg-emerald-400" : "bg-slate-700"}`}
        />
      ))}
    </div>
  );
}
