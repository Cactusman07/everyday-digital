import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CLIENT_LOGOS, balancedLogoWidth, clientLogoSrc } from "./clients";

describe("client logo wall", () => {
  it("has a logo file in public/ for every client", () => {
    for (const c of CLIENT_LOGOS) {
      expect(existsSync(join("public", clientLogoSrc(c.slug))), c.slug).toBe(
        true,
      );
    }
  });

  it("lists each project once", () => {
    const slugs = CLIENT_LOGOS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("sizes logos by area, so wordmarks don't dwarf square marks", () => {
    expect(balancedLogoWidth({ width: 100, height: 100 }, 80)).toBe(80);
    expect(balancedLogoWidth({ width: 400, height: 100 }, 80)).toBe(160);
  });
});
