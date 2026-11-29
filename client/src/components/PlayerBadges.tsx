import type { Badge, BadgeTone } from "../effects/effectRules";
import { Icon } from "./Icon";

const TONES: Record<BadgeTone, string> = {
  good: "bg-emerald-600 text-emerald-50",
  bad: "bg-red-600 text-red-50",
  neutral: "bg-slate-600 text-slate-50",
};

/** Intervalo entre um selo e o seguinte, para o olho acompanhar. */
const STAGGER_MS = 180;

/**
 * O que o jogador acabou de fazer, em selos pequenos sobre o painel dele. O registro de
 * eventos já conta o mesmo em texto, por isso os selos ficam fora do leitor de tela.
 */
export function PlayerBadges({ badges }: { badges: (Badge & { id?: number })[] }) {
  if (badges.length === 0) return null;
  return (
    <ul aria-hidden="true" data-effect="badges" className="pointer-events-none absolute right-1.5 top-1.5 z-10 flex flex-col items-end gap-1">
      {badges.map((badge, i) => (
        <li
          key={badge.id ?? i}
          className={`effect-badge max-w-[9.5rem] truncate rounded-full px-2 py-0.5 text-[11px] font-bold shadow-lg ring-1 ring-black/40 ${TONES[badge.tone]}`}
          style={{ animationDelay: `${i * STAGGER_MS}ms` }}
        >
          <Icon name={badge.icon} /> {badge.label}
        </li>
      ))}
    </ul>
  );
}
