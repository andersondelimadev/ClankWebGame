import { expect, test } from "@playwright/test";
import { Player } from "../support/player";

test("duas pessoas se encontram pelo código e cada uma vê a própria mão", async ({ browser, page }) => {
  const ana = new Player(page);
  // Outro contexto = outro navegador, com armazenamento próprio.
  const other = await browser.newContext();
  const bia = new Player(await other.newPage());

  const code = await ana.createRoom("Ana");
  await bia.joinRoom("Bia", code);
  await expect(ana.page.getByText("Jogadores (2/4)")).toBeVisible();

  await ana.ready();
  await expect(ana.startButton).toBeDisabled();
  await bia.ready();
  await ana.start();
  await bia.enterGame();

  for (const player of [ana, bia]) await expect(player.handCards).toHaveCount(5);
  await expect(ana.myTurnBanner).toBeVisible();
  await expect(bia.page.getByText("Vez de Ana")).toBeVisible();
  await expect(bia.endTurnButton).toBeDisabled();

  await ana.playWholeHand();
  await ana.passTurn();
  await expect(bia.myTurnBanner).toBeVisible();

  expect([...ana.errors, ...bia.errors]).toEqual([]);
  await other.close();
});

test("avisa quando o código da sala não existe", async ({ page }) => {
  const ana = new Player(page);
  await ana.joinRoom("Ana", "0000");
  await expect(page.getByText("Sala não encontrada.")).toBeVisible();
});
