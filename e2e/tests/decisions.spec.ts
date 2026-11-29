import { expect, test } from "@playwright/test";
import { Player } from "../support/player";

test("teleporte, escolha, descarte e alvo abrem, são respondidos e fecham", async ({ page }) => {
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
  // O Boticário pede o descarte antes de oferecer a escolha.
  await expect(page.getByRole("dialog", { name: "Boticário: descarte uma carta" })).toBeVisible();
  await ana.decisionDialog.getByRole("button").first().click();
  await expect(page.getByRole("dialog", { name: "Boticário: escolha um efeito" })).toBeVisible();
  await ana.decisionDialog.getByRole("button", { name: /Ouro/ }).click();
  await expect(ana.decisionDialog).toBeHidden();
  await expect.poll(() => ana.resource("Ouro")).toBe(2);

  await ana.handCards.last().click();
  await expect(page.getByRole("dialog", { name: "Prestidigitação: descarte uma carta" })).toBeVisible();
  const cards = await ana.handCards.count();
  await ana.decisionDialog.getByRole("button").first().click();
  await expect(ana.decisionDialog).toBeHidden();
  // Sai uma carta descartada e entram duas.
  await expect(ana.handCards).toHaveCount(cards + 1);

  await ana.handCards.last().click();
  const target = page.getByRole("dialog", { name: /^Caçador de Tesouros: / });
  await expect(target).toBeVisible();
  const replaced = await target.getByRole("button").first().getAttribute("aria-label");
  await target.getByRole("button").first().click();
  await expect(target).toBeHidden();
  await expect(page.getByRole("heading", { name: "Eventos" }).locator("xpath=following-sibling::ul")).toContainText(
    `Cobaia trocou ${replaced!.replace(" (Masmorra)", "")} na Fileira da Masmorra`,
  );

  expect(ana.errors).toEqual([]);
});
