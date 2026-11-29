import { describe, expect, it } from "vitest";
import type { WPProject } from "@/lib/wordpress";
import { exampleCards } from "./ServiceExamples";

const project = (slug: string, title: string, excerpt = ""): WPProject =>
  ({ slug, title, excerpt, content: `<p>${excerpt}</p>` }) as WPProject;

describe("exampleCards", () => {
  it("lists a service's examples in order, skipping unpublished ones", () => {
    const cards = exampleCards("custom-application-development", [
      project(
        "we-were-earth",
        "We Were Earth: a sci-fi tactics game",
        "A game.",
      ),
      project("plow-foods-operations-portal", "Plow Foods Operations Portal"),
    ]);
    expect(cards.map((c) => c.slug)).toEqual([
      "plow-foods-operations-portal",
      "we-were-earth",
    ]);
  });

  it("uses case study facts for case studies and the title for the rest", () => {
    const [plow, game] = exampleCards("custom-application-development", [
      project("plow-foods-operations-portal", "Plow Foods Operations Portal"),
      project(
        "we-were-earth",
        "We Were Earth: a sci-fi tactics game",
        "A game.",
      ),
    ]);
    expect(plow).toMatchObject({
      title: "Plow Foods",
      caseStudy: true,
      own: true,
      image: "/images/work/plow-foods-operations-portal.png",
    });
    expect(game).toMatchObject({
      title: "We Were Earth",
      label: "Game development · Our own",
      summary: "A game.",
      caseStudy: false,
      own: true,
    });
  });

  it("shows nothing for a service without examples", () => {
    expect(exampleCards("hosting", [project("we-were-earth", "x")])).toEqual(
      [],
    );
  });
});
