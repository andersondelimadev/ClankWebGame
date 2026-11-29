import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ICON_NAMES } from "./iconNames";

describe("ícones", () => {
  it("cada nome tem o seu PNG, e não sobra arquivo", () => {
    const files = readdirSync(new URL("../assets/icons/", import.meta.url)).sort();
    expect(files).toEqual([...ICON_NAMES].sort().map((name) => `${name}.png`));
  });
});
