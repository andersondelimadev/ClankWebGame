/** Dados de exemplo para as histórias. Só o Storybook usa. */
import { fn } from "storybook/test";
import type { CardPreview } from "../hooks/useCardPreview";
import type { PlayerSnapshot, RoomSnapshot } from "../net/snapshot";

export function player(overrides: Partial<PlayerSnapshot> = {}): PlayerSnapshot {
  return {
    id: "ana",
    name: "Ana",
    color: "#38bdf8",
    connected: true,
    ready: true,
    isBot: false,
    botStyle: "cautious",
    knockedOut: false,
    handCount: 5,
    drawPileCount: 5,
    discardPileCount: 0,
    skill: 3,
    swords: 1,
    boots: 2,
    gold: 4,
    clank: 3,
    damage: 2,
    roomId: "entrance",
    points: 0,
    artifactPoints: 0,
    artifactsCarried: 0,
    monkeyIdolsHeld: 0,
    hasMasterKey: false,
    hasBackpack: false,
    hasLeftDungeon: false,
    finalScore: -1,
    outcome: "",
    score: [],
    ...overrides,
  };
}

export const PLAYERS = [
  player(),
  player({ id: "bot-1", name: "Bot 1", color: "#f472b6", isBot: true, clank: 14, damage: 7 }),
  player({ id: "bia", name: "Bia", color: "#a3e635", knockedOut: true, damage: 10, connected: false }),
];

export function room(overrides: Partial<RoomSnapshot> = {}): RoomSnapshot {
  return {
    players: PLAYERS,
    phase: "lobby",
    log: ["Ana entrou na sala.", "Bot 1 entrou na sala."],
    currentPlayerId: "ana",
    turnNumber: 1,
    dungeonRowSlots: [],
    reserveRemaining: {},
    dragonRageTrack: 3,
    blackCubesInBag: 24,
    claimedArtifacts: {},
    claimedMonkeyIdols: {},
    countdownTrack: 0,
    countdownPlayerId: "",
    marketKeysRemaining: 2,
    marketBackpacksRemaining: 2,
    marketCrownsAvailable: [10, 9, 8],
    pendingChoice: null,
    pendingTeleport: null,
    pendingDiscardChoice: null,
    pendingPick: null,
    gemDiscount: 0,
    roomCode: "4827",
    botSpeed: "normal",
    paceAdjustable: true,
    botLevel: "mixed",
    ...overrides,
  };
}

export const HAND = ["burgle", "burgle", "stumble", "sidestep", "scramble"];

export const preview: CardPreview = {
  openDetails: fn(),
  showHover: () => fn(),
  hideHover: fn(),
};
