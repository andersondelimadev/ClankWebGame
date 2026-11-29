/** Transforma os desenhos de `icons.mjs` em PNGs transparentes, usando o navegador instalado. */
import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { ICONS, svgFor } from "./icons.mjs";

/** Três vezes o maior tamanho em que aparecem, para continuar nítido em telas densas. */
const SIZE = 96;
const out = new URL("../../client/src/assets/icons/", import.meta.url);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "msedge" });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
for (const name of Object.keys(ICONS)) {
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svgFor(name, SIZE)}`);
  await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, out)), omitBackground: true });
}
await browser.close();
console.log(`${Object.keys(ICONS).length} ícones em ${fileURLToPath(out)}`);
