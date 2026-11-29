import { ChoiceModal } from "../components/ChoiceModal";
import { DiscardChoiceModal } from "../components/DiscardChoiceModal";
import { PickModal } from "../components/PickModal";
import type { RoomSnapshot } from "../net/snapshot";
import { gameActions } from "../state/gameActions";

/**
 * A janela da decisão pendente de quem está na vez. O teleporte não abre janela: é escolhido
 * clicando no mapa. Sem AnimatePresence: o `exit` nunca completa com framer-motion 12 +
 * React 19.
 */
export function Decisions({ snapshot, hand }: { snapshot: RoomSnapshot; hand: string[] }) {
  const { pendingChoice, pendingDiscardChoice, pendingPick } = snapshot;
  return (
    <>
      {pendingChoice && <ChoiceModal choice={pendingChoice} onChoose={gameActions.resolveChoice} />}
      {pendingDiscardChoice && (
        <DiscardChoiceModal pending={pendingDiscardChoice} hand={hand} onDiscard={gameActions.resolveDiscardChoice} />
      )}
      {pendingPick && <PickModal pending={pendingPick} onPick={gameActions.resolvePick} />}
    </>
  );
}
