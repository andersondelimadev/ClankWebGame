import { HEALTH_TRACK_SIZE } from "@clank/engine";
import type { Badge } from "../effects/effectRules";
import type { PlayerSnapshot } from "../net/snapshot";
import { BOT_STYLE_LABELS } from "../game/botStyles";
import { Avatar } from "./Avatar";
import { ClankCubes } from "./ClankCubes";
import { LifeTrack } from "./LifeTrack";
import { PlayerBadges } from "./PlayerBadges";
import { Icon } from "./Icon";

export function PlayerList({ players, currentPlayerId, badges = [] }: {
  players: PlayerSnapshot[];
  currentPlayerId: string;
  /** O que cada um acabou de fazer. */
  badges?: (Badge & { id?: number })[];
}) {
  return (
    <div className="flex shrink-0 space-x-3 overflow-x-auto p-3 md:block md:min-h-0 md:flex-1 md:shrink md:space-x-0 md:space-y-3 md:overflow-y-auto">
      {players.map((p) => (
        <div key={p.id} className={`relative flex shrink-0 w-56 md:w-auto flex-col gap-2 rounded-xl border p-3 shadow-sm ${p.id === currentPlayerId ? 'border-amber-500/50 bg-slate-800/80 ring-1 ring-amber-500/30' : 'border-slate-700/50 bg-slate-800/30'}`}>
          <PlayerBadges badges={badges.filter((b) => b.playerId === p.id)} />
          <div className="flex items-center gap-2">
            <Avatar name={p.name} color={p.color} size="md" />
            <div className="flex flex-col">
              <span className="font-bold text-sm leading-tight truncate w-32">{p.name}</span>
              {p.isBot && <span className="text-[10px] text-slate-500">{BOT_STYLE_LABELS[p.botStyle]}</span>}
              <span className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider">
                {p.id === currentPlayerId ? 'Turno Atual' : p.knockedOut ? 'Nocauteado' : p.hasLeftDungeon ? 'Escapou' : 'Aguardando'}
              </span>
            </div>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1.5 rounded-lg border border-slate-700/50 bg-slate-950/50 p-1.5">
            <div className="flex items-center justify-between text-xs font-mono font-semibold">
              <span className="flex items-center gap-1 text-emerald-400" title="Vida">
                <Icon name="heart" label="Vida" /> {HEALTH_TRACK_SIZE - p.damage}
              </span>
              <span className="flex items-center gap-1 text-amber-300" title="Pontos">
                <Icon name="star" label="Pontos" /> {p.points}
              </span>
              <span className="flex items-center gap-1 text-slate-300" title="Clank (Cubos)">
                <Icon name="clank" label="Clank (Cubos)" /> {p.clank}
              </span>
            </div>
            <LifeTrack damage={p.damage} />
            {p.clank > 0 && <ClankCubes count={p.clank} color={p.color} />}
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span title="Cartas na mão" className="flex items-center gap-1">
              <Icon name="hand" label="Cartas na mão" className="h-3.5 w-3.5" /> {p.handCount}
            </span>
            <span title="Cartas no monte de compra" className="flex items-center gap-1">
              <Icon name="deck" label="Cartas no monte de compra" className="h-3.5 w-3.5" /> {p.drawPileCount}
            </span>
            <span title="Cartas na pilha de descarte" className="flex items-center gap-1">
              <Icon name="discard" label="Cartas na pilha de descarte" className="h-3.5 w-3.5" /> {p.discardPileCount}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
