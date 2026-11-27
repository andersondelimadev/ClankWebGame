/** A tela da partida: lê a sessão, calcula o que depende do jogador e distribui aos painéis. */
import { motion } from "framer-motion";
import { BOARD } from "@clank/engine";
import { ArtifactPanel } from "../components/ArtifactPanel";
import { CardDetailModal } from "../components/CardDetailModal";
import { ChoiceModal } from "../components/ChoiceModal";
import { DiscardChoiceModal } from "../components/DiscardChoiceModal";
import { DragonPanel } from "../components/DragonPanel";
import { DungeonRow } from "../components/DungeonRow";
import { EventLog } from "../components/EventLog";
import { EventPopups } from "../components/EventPopups";
import { Hand } from "../components/Hand";
import { HoverCardTooltip } from "../components/HoverCardTooltip";
import { MapActions } from "../components/MapActions";
import { MarketPanel } from "../components/MarketPanel";
import { OpponentTicker } from "../components/OpponentTicker";
import { PlayerList } from "../components/PlayerList";
import { Reserve } from "../components/Reserve";
import { SessionButtons } from "../components/SessionButtons";
import { TurnBanner } from "../components/TurnBanner";
import { TurnControls } from "../components/TurnControls";
import { WelcomeModal } from "../components/WelcomeModal";
import { useEffects } from "../effects/effectsStore";
import { toggleReducedEffects, useEffectsPreference } from "../effects/preferences";
import { BoardMap } from "../game/BoardMap";
import { useCardPreview } from "../hooks/useCardPreview";
import { useTutorial } from "../hooks/useTutorial";
import type { RoomSnapshot } from "../net/snapshot";
import { gameActions } from "../state/gameActions";
import { lobbyActions, useSession } from "../state/sessionStore";

export function GameScreen({ snapshot, mySessionId }: { snapshot: RoomSnapshot; mySessionId: string }) {
  const hand = useSession((s) => s.hand);
  const actionError = useSession((s) => s.actionError);
  const { preview, hover, detailCardId, closeDetails } = useCardPreview();
  const { showTutorial, openTutorial, closeTutorial } = useTutorial();
  const notices = useSession((s) => s.notices);
  const badges = useEffects((s) => s.badges);
  const reducedEffects = useEffectsPreference((s) => s.reduced);

  const isMyTurn = snapshot.currentPlayerId === mySessionId;
  const me = snapshot.players.find((p) => p.id === mySessionId);
  const currentPlayer = snapshot.players.find((p) => p.id === snapshot.currentPlayerId);
  const myRoom = me ? BOARD.rooms[me.roomId] : undefined;
  const artifactValue = myRoom && !snapshot.claimedArtifacts[myRoom.id] ? myRoom.artifactValue : undefined;
  const artifactLimit = me?.hasBackpack ? 2 : 1;

  const session = {
    onLeave: lobbyActions.leaveRoom,
    onHelp: openTutorial,
    reducedEffects,
    onToggleEffects: toggleReducedEffects,
  };

  return (
    <main className="flex h-dvh w-dvw flex-col overflow-y-auto bg-slate-950 font-sans text-slate-100 select-none md:flex-row md:overflow-hidden">
      {/* Sem AnimatePresence nos modais: o `exit` nunca completa com framer-motion 12 +
          React 19, e um modal em tela cheia ficaria preso. Só a entrada é animada. */}
      {detailCardId && <CardDetailModal cardId={detailCardId} onClose={closeDetails} />}
      {showTutorial && <WelcomeModal onClose={closeTutorial} />}
      <HoverCardTooltip hover={hover} />
      <EventPopups popups={notices} />
      <OpponentTicker badges={badges} opponents={snapshot.players.filter((p) => p.id !== mySessionId)} />

      {/* LEFT SIDEBAR: Dragon + Players */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-800 bg-slate-900 z-10 shadow-[0_4px_24px_rgba(0,0,0,0.5)] md:h-full md:w-64 md:border-b-0 md:border-r md:shadow-[4px_0_24px_rgba(0,0,0,0.5)]">
        <DragonPanel
          rageTrack={snapshot.dragonRageTrack}
          blackCubes={snapshot.blackCubesInBag}
          playerClank={snapshot.players.reduce((sum, p) => sum + p.clank, 0)}
        />
        <PlayerList players={snapshot.players} currentPlayerId={snapshot.currentPlayerId} badges={badges} />
        <EventLog log={snapshot.log} />
        <SessionButtons placement="sidebar" {...session} />
      </aside>

      {/* CENTER: Board + Bottom Panel */}
      <section className="flex min-h-[60vh] flex-1 flex-col relative overflow-hidden bg-slate-950 md:min-h-0">
        {isMyTurn && snapshot.pendingChoice && (
          <ChoiceModal choice={snapshot.pendingChoice} onChoose={gameActions.resolveChoice} />
        )}
        {isMyTurn && snapshot.pendingDiscardChoice && (
          <DiscardChoiceModal
            pending={snapshot.pendingDiscardChoice}
            hand={hand}
            onDiscard={gameActions.resolveDiscardChoice}
          />
        )}

        <TurnBanner isMyTurn={isMyTurn} currentPlayerId={snapshot.currentPlayerId} currentPlayer={currentPlayer} />

        {/* Board Area */}
        <div className="relative flex-1 overflow-hidden">
          <BoardMap
            players={snapshot.players}
            claimedArtifacts={snapshot.claimedArtifacts}
            currentRoomId={myRoom?.id}
            reachableRoomIds={new Set(myRoom?.tunnels.map((t) => t.to) ?? [])}
            onRoomClick={
              isMyTurn ? (snapshot.pendingTeleport ? gameActions.teleportTo : gameActions.movePlayer) : undefined
            }
          />

          {actionError && (
            <motion.div
              initial={{ opacity: 0, y: -20, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              className="absolute top-6 left-1/2 z-50 rounded-xl bg-red-950/90 px-6 py-3 text-sm font-semibold text-red-200 shadow-2xl ring-1 ring-red-500/50 backdrop-blur-sm pointer-events-none"
            >
              {actionError}
            </motion.div>
          )}
        </div>

        <MapActions
          teleportCardName={isMyTurn ? snapshot.pendingTeleport?.cardName : undefined}
          canLeaveDungeon={!!myRoom?.isEntrance}
          isMyTurn={isMyTurn}
          onLeaveDungeon={gameActions.leaveDungeon}
        />

        {/* Bottom Panel: Hand & Resources */}
        <div className="relative flex shrink-0 h-44 flex-col border-t border-slate-800 bg-slate-900 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] z-20 sm:h-48 sm:flex-row">
          <Hand hand={hand} isMyTurn={isMyTurn} onPlay={gameActions.playCard} preview={preview} />
          <TurnControls
            me={me}
            isMyTurn={isMyTurn}
            handCount={hand.length}
            onPlayAll={gameActions.playAllCards}
            onEndTurn={gameActions.endTurn}
          />
        </div>
      </section>

      {/* RIGHT SIDEBAR: Dungeon Row & Market */}
      <aside className="flex w-full shrink-0 flex-col border-t border-slate-800 bg-slate-900 z-10 shadow-[0_-4px_24px_rgba(0,0,0,0.5)] md:h-full md:w-72 md:border-t-0 md:border-l md:shadow-[-4px_0_24px_rgba(0,0,0,0.5)]">
        <div className="flex max-h-[45vh] flex-col overflow-y-auto p-3 gap-4 md:max-h-none md:h-full" style={{ scrollbarWidth: "thin" }}>
          {artifactValue !== undefined && artifactValue > 0 && (
            <ArtifactPanel
              value={artifactValue}
              isMyTurn={isMyTurn}
              atLimit={(me?.artifactsCarried ?? 0) >= artifactLimit}
              limit={artifactLimit}
              onTake={gameActions.takeArtifact}
            />
          )}
          {myRoom?.isMarket && (
            <MarketPanel
              keys={snapshot.marketKeysRemaining}
              backpacks={snapshot.marketBackpacksRemaining}
              crowns={snapshot.marketCrownsAvailable}
              hasKey={!!me?.hasMasterKey}
              hasBackpack={!!me?.hasBackpack}
              isMyTurn={isMyTurn}
              onBuy={gameActions.buyMarketItem}
            />
          )}
          <DungeonRow
            slots={snapshot.dungeonRowSlots}
            isMyTurn={isMyTurn}
            onAcquire={gameActions.acquireCard}
            onFight={gameActions.fightMonster}
            preview={preview}
          />
          <Reserve
            remainingByCard={snapshot.reserveRemaining}
            isMyTurn={isMyTurn}
            onAcquire={gameActions.acquireFromReserve}
            preview={preview}
          />
          <SessionButtons placement="bottom" {...session} />
        </div>
      </aside>
    </main>
  );
}
