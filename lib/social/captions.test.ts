import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fallbackCaptions, writeCaptions } from "./captions";
import { parseSharePayload } from "./types";

const post = parseSharePayload({
  type: "post",
  title: "New article",
  url: "https://everydaydigital.co.nz/blog/new-article",
});

const written = {
  linkedin: "LinkedIn caption",
  facebook: "Facebook caption",
  instagram: "Instagram caption",
};

/** Has the Messages API answer with these fields; the SDK itself is real. */
function stubReply(fields: object) {
  const fetchMock = vi.fn(async () =>
    Response.json({ type: "message", role: "assistant", ...fields }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("writeCaptions", () => {
  beforeEach(() => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the captions Claude writes", async () => {
    const fetchMock = stubReply({
      stop_reason: "end_turn",
      stop_details: null,
      content: [{ type: "text", text: JSON.stringify(written) }],
    });
    expect(await writeCaptions(post)).toEqual({ captions: written, ai: true });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each([
    [{ type: "refusal", category: "cyber" }, "declined (cyber)"],
    [{ type: "refusal", category: null }, "declined (unknown)"],
    [null, "declined (unknown)"],
  ])(
    "uses the templates when Claude declines with %j",
    async (stopDetails, message) => {
      stubReply({
        stop_reason: "refusal",
        stop_details: stopDetails,
        content: [],
      });
      expect(await writeCaptions(post)).toEqual({
        captions: fallbackCaptions(post),
        ai: false,
      });
      expect(console.error).toHaveBeenCalledWith(
        "[social] caption fallback:",
        expect.objectContaining({ message }),
      );
    },
  );

  it("doesn't call Claude without an API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const fetchMock = stubReply({});
    expect(await writeCaptions(post)).toEqual({
      captions: fallbackCaptions(post),
      ai: false,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
