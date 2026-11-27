/**
 * Fim de linha: o repositório usa só LF (ver .gitattributes). Já houve arquivo gravado com
 * "\r\r\n": o código funcionava, mas cada linha contava em dobro e os diffs ficavam ilegíveis.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("..", import.meta.url);

test("nenhum arquivo de texto do repositório tem retorno de carro", () => {
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const offenders = tracked.filter((name) => {
    let content;
    try {
      content = readFileSync(new URL(name.split("/").map(encodeURIComponent).join("/"), root));
    } catch (error) {
      if (error.code === "ENOENT") return false; // apagado e ainda não commitado
      throw error;
    }
    // Um byte zero indica arquivo binário (imagens).
    return !content.includes(0) && content.includes(13);
  });
  assert.deepEqual(offenders, []);
});
