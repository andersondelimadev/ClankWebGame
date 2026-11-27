import { useState } from "react";

const TUTORIAL_SEEN_KEY = "clank_tutorial_seen";

/** O tutorial aparece sozinho na primeira partida deste navegador. */
export function useTutorial() {
  const [showTutorial, setShowTutorial] = useState(() => {
    try {
      return !localStorage.getItem(TUTORIAL_SEEN_KEY);
    } catch {
      return false;
    }
  });
  const closeTutorial = () => {
    setShowTutorial(false);
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
    } catch {
      // localStorage indisponível -- sem-op, só reaparece toda vez
    }
  };
  return { showTutorial, openTutorial: () => setShowTutorial(true), closeTutorial };
}
