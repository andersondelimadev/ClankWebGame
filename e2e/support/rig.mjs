/**
 * Carregado SÓ pelo servidor dos testes de navegador (`node --import`). O código de
 * produção não sabe que isto existe.
 *
 * 1. O acaso ganha uma semente, para a rodada ser repetível.
 * 2. Para a pessoa chamada "Cobaia", as primeiras cartas jogadas viram cartas que abrem
 *    cada tipo de decisão, na ordem de `DECISION_CARDS`.
 */
import { GameEngine } from "../../engine/src/game.ts";

const DECISION_CARDS = ["teleporter", "apothecary", "sleight-of-hand"];

/** Gerador pseudoaleatório com semente (mulberry32). */
let seed = 2026;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const queues = new WeakMap();
const playCard = GameEngine.prototype.playCard;
GameEngine.prototype.playCard = function (playerId, cardId) {
  const player = this.state.players.find((p) => p.id === playerId);
  if (player?.name === "Cobaia") {
    if (!queues.has(this)) queues.set(this, [...DECISION_CARDS]);
    const queue = queues.get(this);
    const index = player.hand.indexOf(cardId);
    if (queue.length > 0 && index !== -1) {
      cardId = queue.shift();
      player.hand[index] = cardId;
    }
  }
  return playCard.call(this, playerId, cardId);
};
