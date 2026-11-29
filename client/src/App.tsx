import { useState } from "react";
import { MotionConfig } from "framer-motion";
import { useEffectsPreference } from "./effects/preferences";
import { EffectsLayer } from "./screens/EffectsLayer";
import { EndScreen } from "./screens/EndScreen";
import { GameScreen } from "./screens/GameScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { LobbyScreen } from "./screens/LobbyScreen";
import { ReconnectingScreen } from "./screens/ReconnectingScreen";
import { lobbyActions, useSession } from "./state/sessionStore";
import type { WatchOptions } from "./net/snapshot";

/** Aplica a preferência de movimento e os efeitos de tela inteira a qualquer tela. */
export default function App() {
  const reduced = useEffectsPreference((s) => s.reduced);
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      <CurrentScreen />
      <EffectsLayer />
    </MotionConfig>
  );
}

/** Escolhe a tela conforme o momento da sessão. */
function CurrentScreen() {
  const sessionId = useSession((s) => s.sessionId);
  const snapshot = useSession((s) => s.snapshot);
  const error = useSession((s) => s.error);
  const connecting = useSession((s) => s.connecting);
  const reconnecting = useSession((s) => s.reconnecting);
  // O que a pessoa digitou fica aqui para continuar preenchido depois de sair de uma sala.
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");

  if (!sessionId || !snapshot) {
    if (reconnecting) return <ReconnectingScreen />;
    return (
      <HomeScreen
        name={name}
        joinCode={joinCode}
        connecting={connecting}
        error={error}
        onNameChange={setName}
        onJoinCodeChange={setJoinCode}
        onCreate={() => lobbyActions.createRoom(name || "Jogador")}
        onWatch={(options?: WatchOptions) => lobbyActions.watchBots(options)}
        onJoin={() => lobbyActions.joinRoom(joinCode, name || "Jogador")}
      />
    );
  }

  if (snapshot.phase === "ended") return <EndScreen snapshot={snapshot} onLeave={lobbyActions.leaveRoom} />;
  if (snapshot.phase === "playing") return <GameScreen snapshot={snapshot} mySessionId={sessionId} />;

  return (
    <LobbyScreen
      roomCode={snapshot.roomCode}
      mySessionId={sessionId}
      snapshot={snapshot}
      onToggleReady={lobbyActions.toggleReady}
      onAddBot={lobbyActions.addBot}
      onRemoveBot={lobbyActions.removeBot}
      onSetColor={lobbyActions.setColor}
      onSetBotLevel={lobbyActions.setBotLevel}
      onStartGame={lobbyActions.startGame}
      onLeave={lobbyActions.leaveRoom}
    />
  );
}
