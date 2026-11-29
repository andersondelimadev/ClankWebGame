import { expect, test } from "@playwright/test";
import { Player } from "../support/player";

/**
 * `trial: true` faz todas as conferências de um clique (visível, parado e sem nada por
 * cima) sem clicar de fato.
 */
const CLICKABLE = { trial: true, timeout: 3000 } as const;

test("@celular nenhum aviso ou botão encobre as salas do mapa", async ({ page }) => {
  // O primeiro card da "Cobaia" é um teleporte (ver support/rig.mjs).
  const ana = new Player(page);
  await ana.createRoom("Cobaia");
  await ana.ready();
  await ana.start();
  const firstRoom = page.getByRole("button", { name: "Ir para Corredor de Pedra" });

  // Sem Artefato não há saída, então nem o botão aparece.
  await expect(page.getByRole("button", { name: "Sair da Masmorra!" })).toHaveCount(0);
  await firstRoom.click(CLICKABLE);

  await ana.handCards.last().click();
  await expect(ana.teleportBanner).toBeVisible();
  // Com o aviso de teleporte aberto, a sala continua à vista e clicável.
  await firstRoom.click();
  await expect(ana.teleportBanner).toBeHidden();

  await page.getByRole("button", { name: "Ir para Entrada da Masmorra" }).click(CLICKABLE);
});
