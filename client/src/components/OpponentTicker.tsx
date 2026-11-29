import { Fragment } from "react";
import type { Badge } from "../effects/effectRules";
import type { PlayerSnapshot } from "../net/snapshot";
import { Icon } from "./Icon";

type Seat = Pick<PlayerSnapshot, "id" | "name" | "color">;

/**
 * No celular os painéis dos jogadores ficam fora da tela enquanto se joga. Esta faixa traz
 * para o topo, por um instante e sem receber cliques, o que cada oponente acabou de fazer.
 */
export function OpponentTicker({ badges, opponents }: { badges: (Badge & { id?: number })[]; opponents: Seat[] }) {
  const news = opponents
    .map((seat) => ({ seat, own: badges.filter((badge) => badge.playerId === seat.id) }))
    .filter(({ own }) => own.length > 0);
  if (news.length === 0) return null;
  return (
    <ul
      aria-hidden="true"
      data-effect="ticker"
      className="pointer-events-none fixed inset-x-0 top-2 z-[73] flex flex-col items-center gap-1 px-3 md:hidden"
    >
      {news.map(({ seat, own }) => (
        <li
          // A chave muda com a notícia, para a animação recomeçar.
          key={`${seat.id}-${own[0].id}`}
          className="effect-badge flex max-w-full items-center gap-1.5 rounded-full bg-slate-950/95 px-3 py-1 text-[11px] font-semibold text-slate-100 shadow-lg ring-1 ring-white/15"
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seat.color }} />
          <span className="shrink-0 font-bold">{seat.name}:</span>
          <span className="truncate">
            {own.map((badge, i) => (
              <Fragment key={badge.id ?? i}>
                {i > 0 && " · "}
                <Icon name={badge.icon} /> {badge.label}
              </Fragment>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
