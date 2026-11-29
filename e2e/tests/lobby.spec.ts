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

test("o nível escolhido vale para os bots da sala, e até quatro jogadores cabem", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  for (let i = 0; i < 3; i++) await ana.addBot();
  await expect(page.getByText("Jogadores (4/4)")).toBeVisible();
  // Misto é o padrão: os dois jeitos se alternam.
  await expect(page.getByText("cauteloso", { exact: true })).toHaveCount(2);
  await expect(page.getByText("ousado", { exact: true })).toHaveCount(1);

  await page.getByRole("button", { name: "Ousado", exact: true }).click();

  await expect(page.getByText("ousado", { exact: true })).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Ousado", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(ana.errors).toEqual([]);
});

test("avisa quando o código da sala não existe", async ({ page }) => {
  const ana = new Player(page);
  await ana.joinRoom("Ana", "0000");
  await expect(page.getByText("Sala não encontrada.")).toBeVisible();
});
