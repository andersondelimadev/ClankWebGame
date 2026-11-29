/**
 * As animações precisam ser FIÉIS (mostrar o que aconteceu) e NÃO ATRAPALHAR (o jogo
 * continua clicável por baixo).
 */
import { expect, test, type Page } from "@playwright/test";
import { Player } from "../support/player";

const scene = (page: Page) => page.getByRole("region", { name: "Ataque do dragão" });
const logLines = (page: Page) => page.getByRole("heading", { name: "Eventos" }).locator("xpath=following-sibling::ul/li");
const myHealth = async (page: Page) => Number((await page.getByTitle("Vida", { exact: true }).first().innerText()).replace(/\D/g, ""));

async function startAgainstBot(player: Player) {
  await player.createRoom("Ana");
  await player.addBot();
  await player.ready();
  await player.start();
}

/** Passa turnos até o dragão atacar; devolve as linhas do registro que vieram junto. */
async function playUntilDragon(ana: Player) {
  for (let turn = 0; turn < 20; turn++) {
    await ana.waitForMyTurn();
    await ana.playWholeHand();
    const before = await logLines(ana.page).first().innerText();
    const health = await myHealth(ana.page);
    // O ataque pode vir no turno do bot, que então espera a cena acabar.
    await ana.endTurn(() => scene(ana.page).isVisible());
    if (await scene(ana.page).isVisible()) {
      const lines = await logLines(ana.page).allInnerTexts();
      const end = lines.indexOf(before);
      return { fresh: end === -1 ? null : lines.slice(0, end), healthBefore: health };
    }
  }
  throw new Error("o dragão não atacou em 20 turnos");
}

test("a cena do dragão mostra os cubos e o dano que o registro conta", async ({ page }) => {
  const ana = new Player(page);
  await startAgainstBot(ana);

  const { fresh, healthBefore } = await playUntilDragon(ana);

  expect(fresh).not.toBeNull();
  const drawn = fresh!.flatMap((line) => line.match(/^O dragão atacou! (\d+) cubo/)?.[1] ?? []).map(Number);
  expect(drawn.length).toBeGreaterThan(0);
  const total = drawn.reduce((sum, n) => sum + n, 0);
  await expect(scene(page).getByRole("list", { name: `${total} cubo(s) sorteado(s)` }).getByRole("listitem")).toHaveCount(total);

  const mine = scene(page).getByText(/Você perdeu \d+ de vida/);
  const lost = (await mine.count()) > 0 ? Number((await mine.innerText()).match(/\d+/)![0]) : 0;
  expect(await myHealth(page)).toBe(healthBefore - lost);
  expect(ana.errors).toEqual([]);
});

test("a cena não bloqueia o jogo: o clique atravessa, e Esc também a encerra", async ({ page }) => {
  const ana = new Player(page);
  await startAgainstBot(ana);

  await playUntilDragon(ana);
  // Um botão que responde mesmo no turno do bot, que é quando o dragão costuma vir.
  await page.getByRole("button", { name: "Ajuda / tutorial" }).first().click({ timeout: 1000 });
  await expect(scene(page)).toBeHidden({ timeout: 500 });
  await page.getByRole("button", { name: "Entendi, vamos lá!" }).click();

  await playUntilDragon(ana);
  await page.keyboard.press("Escape");
  await expect(scene(page)).toBeHidden({ timeout: 500 });
  expect(ana.errors).toEqual([]);
});

test("com menos movimento pedido no sistema, o ataque vira só um aviso", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const ana = new Player(page);
  const notices = await ana.recordNotices();
  await startAgainstBot(ana);

  const warned = async () => (await notices()).some((text) => /O dragão atacou!/.test(text));
  for (let turn = 0; turn < 20 && !(await warned()); turn++) {
    await ana.playWholeHand();
    await ana.endTurn();
    await expect(scene(page)).toBeHidden({ timeout: 100 });
  }
  await expect.poll(warned).toBe(true);
  await expect(page.locator("[data-effect=hurt]")).toHaveCount(0);
});

test("o botão de reduzir animações fica lembrado", async ({ page }) => {
  const ana = new Player(page);
  await startAgainstBot(ana);
  const toggle = page.getByRole("button", { name: "Reduzir animações" });

  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await page.reload();

  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});

test("os selos do oponente aparecem no painel dele e somem sozinhos", async ({ page }) => {
  const ana = new Player(page);
  await startAgainstBot(ana);
  await ana.playWholeHand();
  // Espera passarem os meus próprios selos.
  await expect(page.locator("[data-effect=badges]")).toHaveCount(0);

  const botPanel = page.locator("div").filter({ has: page.getByText("Bot 1", { exact: true }) }).filter({ has: page.getByTitle("Cartas na mão") }).last();
  const botBadge = botPanel.locator("[data-effect=badges] li").first();
  // Os selos aparecem enquanto o bot joga; quando a vez volta eles já podem ter sumido.
  await ana.endTurn(() => botBadge.isVisible());

  await expect(botBadge).toBeVisible();
  await expect(page.locator("[data-effect=badges]")).toHaveCount(0);
});

test("o peão desliza até a sala e a carta que sai da Masmorra é a que foi levada", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.ready();
  await ana.start();
  const pawn = page.locator("[data-pawn=Ana]");
  let moved = false;
  let tookCard = false;

  for (let turn = 0; turn < 10 && !(moved && tookCard); turn++) {
    await ana.playWholeHand();
    if (!moved && (await ana.resource("Botas")) >= 1) {
      const start = (await pawn.boundingBox())!;
      await page.getByRole("button", { name: "Ir para Corredor de Pedra" }).click();
      await expect.poll(async () => (await pawn.boundingBox())!.y).toBeGreaterThan(start.y + 5);
      moved = true;
    }
    if (!tookCard) {
      const skill = await ana.resource("Habilidade");
      const swords = await ana.resource("Espadas");
      const cards = page.getByRole("button", { name: /^(Comprar|Atacar) / });
      for (const card of await cards.all()) {
        const label = (await card.getAttribute("aria-label")) ?? "";
        const text = await card.innerText();
        const cost = Number(text.match(/^\s*(\d+)\s*$/m)?.[1] ?? 99);
        if (cost > (label.startsWith("Atacar") ? swords : skill)) continue;
        const image = await card.locator("img").first().getAttribute("src");
        await card.click();
        // Uma carta pode exigir estar nas profundezas; então tenta a próxima.
        const leaving = page.locator("[data-effect=leaving-card] img");
        if (await leaving.first().waitFor({ timeout: 700 }).then(() => true, () => false)) {
          await expect(leaving.first()).toHaveAttribute("src", image!);
          tookCard = true;
          break;
        }
      }
    }
    if (!(moved && tookCard)) {
      // Uma carta recém-comprada pode pedir uma escolha, que impede de passar a vez.
      while (await ana.answerDecision());
      await ana.endTurn();
    }
  }

  expect({ moved, tookCard }).toEqual({ moved: true, tookCard: true });
});
