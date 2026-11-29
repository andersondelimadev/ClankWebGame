/**
 * Carregado SÓ pelo servidor dos testes de navegador (`node --import`). O código de
 * produção não sabe que isto existe.
 *
 * 1. O acaso do motor ganha uma semente, para cada rodada sortear as mesmas cartas.
 * 2. Para a pessoa chamada "Cobaia", as primeiras cartas jogadas viram cartas que abrem
 *    cada tipo de decisão, na ordem de `DECISION_CARDS`.
 */
import { GameEngine } from "../../engine/src/game.ts";

const DECISION_CARDS = ["invoker-of-the-ancients", "apothecary", "sleight-of-hand", "treasure-hunter"];

/** Gerador pseudoaleatório com semente (mulberry32). */
let seed = 2026;
function seeded() {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// A biblioteca de rede também sorteia números, em quantidade que varia de rodada para
// rodada. Se todos dividissem a mesma sequência, as cartas mudariam: só o motor a usa.
const unseeded = Math.random;
// No Windows os caminhos da pilha usam barra invertida.
const calledByEngine = () => new Error().stack.replaceAll("\\", "/").includes("/engine/src/");
Math.random = () => (calledByEngine() ? seeded() : unseeded());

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
