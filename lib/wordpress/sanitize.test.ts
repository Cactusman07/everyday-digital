import { describe, expect, it } from "vitest";
import { sanitize } from "./sanitize";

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
});
