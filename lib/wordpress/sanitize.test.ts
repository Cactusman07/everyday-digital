import { describe, expect, it, vi } from "vitest";
import { sanitize } from "./sanitize";

// Counts calls into sanitize-html, keeping its real behaviour
const calls = vi.hoisted(() => ({ n: 0 }));
vi.mock("sanitize-html", async (importOriginal) => {
  const real = (
    await importOriginal<{ default: typeof import("sanitize-html") }>()
  ).default;
  const counted = ((...args: Parameters<typeof real>) => {
    calls.n++;
    return real(...args);
  }) as typeof real;
  return { default: Object.assign(counted, real) };
});

describe("sanitize", () => {
  it("adds noopener to links that open a new tab, keeping their own rel", () => {
    expect(
      sanitize('<a href="https://x.nz" target="_blank" rel="nofollow">x</a>'),
    ).toBe(
      '<a href="https://x.nz" target="_blank" rel="nofollow noopener noreferrer">x</a>',
    );
    expect(sanitize('<a href="/about">x</a>')).toBe('<a href="/about">x</a>');
  });

  it("drops scripts and event handlers", () => {
    expect(sanitize('<p onclick="x()">Hi<script>x()</script></p>')).toBe(
      "<p>Hi</p>",
    );
  });

  it("cleans each distinct piece of HTML only once", () => {
    const html = "<p>Listed on many pages</p>";
    const before = calls.n;
    expect(sanitize(html)).toBe(html);
    expect(sanitize(html)).toBe(html);
    expect(calls.n - before).toBe(1);
  });
});
