/**
 * Efeitos de tela inteira. Fica acima das telas porque o golpe que encerra a partida
 * precisa aparecer mesmo com a tela final já aberta.
 */
import { DragonScene } from "../components/DragonScene";
import { HurtVignette } from "../components/HurtVignette";
import { dismissScene, useEffects } from "../effects/effectsStore";
import { useSession } from "../state/sessionStore";

const closeScene = () => dismissScene();

export function EffectsLayer() {
  const scene = useEffects((s) => s.scene);
  const hurtId = useEffects((s) => s.hurtId);
  const players = useSession((s) => s.snapshot?.players);
  const myId = useSession((s) => s.sessionId);

  if (!players || !myId) return null;
  return (
    <>
      {hurtId !== null && <HurtVignette key={hurtId} />}
      {scene && <DragonScene key={scene.id} scene={scene} players={players} myId={myId} onDismiss={closeScene} />}
    </>
  );
}
