import { BotFeed } from "../components/BotFeed";
import { useEffects } from "../effects/effectsStore";
import type { CardPreview } from "../hooks/useCardPreview";
import type { RoomSnapshot } from "../net/snapshot";
import { lobbyActions } from "../state/sessionStore";

/** Liga a linha das jogadas dos bots à sessão; não aparece em mesa sem bots. */
export function BotFeedBar({ snapshot, preview }: { snapshot: RoomSnapshot; preview: CardPreview }) {
  const narration = useEffects((s) => s.narration);
  if (!snapshot.players.some((p) => p.isBot)) return null;
  return (
    <BotFeed
      actor={snapshot.players.find((p) => p.id === narration?.playerId)}
      narration={narration}
      speed={snapshot.botSpeed}
      onSpeedChange={snapshot.paceAdjustable ? lobbyActions.setBotSpeed : undefined}
      preview={preview}
    />
  );
}
