/**
 * A interface não usa emojis: eles mudam de desenho em cada aparelho e poluem a partida. No
 * lugar deles há ícones próprios (`Icon`, desenhados em `scripts/icons/`).
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../client/src", import.meta.url));
/** Emojis e os símbolos que o sistema desenha como figura (espadas, estrela, ampulheta...). */
const PICTOGRAPH = /[\p{Extended_Pictographic}⌀-⏿☀-➿⤀-⥿⬀-⯿\u{1F000}-\u{1FAFF}]/u;
const COMMENT = /^\s*(\/\/|\/\*|\*|\{\/\*)/;

test("nenhum emoji no código da interface", () => {
  const offenders = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((name) => /\.(ts|tsx|css)$/.test(name))
    .flatMap((name) =>
      readFileSync(path.join(root, name), "utf8")
        .split("\n")
        .flatMap((line, index) => (!COMMENT.test(line) && PICTOGRAPH.test(line) ? [`${name}:${index + 1}`] : [])),
    );
  assert.deepEqual(offenders, []);
});
