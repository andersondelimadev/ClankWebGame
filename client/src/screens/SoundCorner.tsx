import { SoundButton } from "../components/SoundButton";
import { cycleSoundLevel, useSoundPreference } from "../sound/preferences";
import { useSession } from "../state/sessionStore";

/** O som na tela inicial; na partida ele fica junto dos outros botões. */
export function SoundCorner() {
  const level = useSoundPreference((s) => s.level);
  const inRoom = useSession((s) => s.sessionId !== null);
  if (inRoom) return null;
  return (
    <SoundButton
      level={level}
      onClick={cycleSoundLevel}
      className="fixed right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/90 ring-1 ring-white/15 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-amber-200"
    />
  );
}
