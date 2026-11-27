import { expect, test } from "@playwright/test";
import { Player } from "../support/player";

test("teleporte, escolha e descarte abrem, são respondidos e fecham", async ({ page }) => {
  // "Cobaia" é o nome que o servidor de teste reconhece (ver support/rig.mjs).
  const ana = new Player(page);
  await ana.createRoom("Cobaia");
  await ana.ready();
  await ana.start();

  await ana.handCards.last().click();
  await expect(ana.teleportBanner).toBeVisible();
  // Pelo teclado: as salas do mapa também são botões para quem não usa o mouse.
  await page.getByRole("button", { name: "Ir para Corredor de Pedra" }).press("Enter");
  await expect(ana.teleportBanner).toBeHidden();

  await ana.handCards.last().click();
  await expect(page.getByRole("dialog", { name: "Boticário: escolha um efeito" })).toBeVisible();
  await ana.decisionDialog.getByRole("button", { name: /Moedas/ }).click();
  await expect(ana.decisionDialog).toBeHidden();
  await expect.poll(() => ana.resource("Gold")).toBe(2);

  await ana.handCards.last().click();
  await expect(page.getByRole("dialog", { name: "Prestidigitação: descarte uma carta" })).toBeVisible();
  const cards = await ana.handCards.count();
  await ana.decisionDialog.getByRole("button").first().click();
  await expect(ana.decisionDialog).toBeHidden();
  // Sai uma carta descartada e entram duas.
  await expect(ana.handCards).toHaveCount(cards + 1);

  expect(ana.errors).toEqual([]);
});
