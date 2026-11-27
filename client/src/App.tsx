/** Escolhe a tela conforme o momento da sessão. */
import { useState } from "react";
import { EndScreen } from "./screens/EndScreen";
import { GameScreen } from "./screens/GameScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { LobbyScreen } from "./screens/LobbyScreen";
import { ReconnectingScreen } from "./screens/ReconnectingScreen";
import { lobbyActions, useSession } from "./state/sessionStore";

export default function App() {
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
      onStartGame={lobbyActions.startGame}
      onLeave={lobbyActions.leaveRoom}
    />
  );
}
