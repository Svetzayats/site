import { describe, expect, it } from "vitest";
import {
  filterConcepts,
  selectionFromParams,
  selectionToParams,
  sortConcepts,
  toConcept,
  type Selection,
} from "./concepts";

const book = toConcept("happy-book", {
  title: "Happy Book",
  date: "2026-01-01",
  sources: ["book"],
  categories: ["Happiness"],
  tags: ["well-being"],
});
const course = toConcept("wellbeing-course", {
  title: "Well-being Course",
  date: "2026-03-01",
  sources: ["course"],
  categories: ["happiness", "cognitive psychology"],
  tags: ["well-being", "habits"],
});
const auth = toConcept("auth", {
  title: "Auth",
  sources: ["docs", "article"],
  categories: ["development"],
  tags: ["auth"],
});
const bare = toConcept("bare", { title: "No tags at all" });
const all = [book, course, auth, bare];

const emptySelection = (): Selection => ({
  source: new Set(),
  category: new Set(),
  tag: new Set(),
});

const sel = (s: Partial<Record<keyof Selection, string[]>>): Selection => ({
  ...emptySelection(),
  ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, new Set(v)])),
});

describe("toConcept", () => {
  it("normalises tags to lowercase and dedupes", () => {
    const c = toConcept("x", { title: "X", tags: ["Auth", "auth ", "OAuth"] });
    expect(c.tags).toEqual(["auth", "oauth"]);
  });

  it("defaults missing taxonomy to empty arrays", () => {
    expect(bare).toMatchObject({ sources: [], categories: [], tags: [] });
  });
});

describe("filterConcepts", () => {
  it("returns everything (including untagged) when nothing is selected", () => {
    expect(filterConcepts(all, emptySelection())).toEqual(all);
  });

  it("ORs values within a facet", () => {
    const result = filterConcepts(all, sel({ source: ["book", "docs"] }));
    expect(result).toEqual([book, auth]);
  });

  it("ANDs across facets", () => {
    const result = filterConcepts(
      all,
      sel({ category: ["happiness"], tag: ["habits"] }),
    );
    expect(result).toEqual([course]);
  });
});

describe("URL params", () => {
  it("round-trips a selection", () => {
    const s = sel({ source: ["book"], tag: ["auth", "well-being"] });
    const params = selectionToParams(s);
    expect(params.toString()).toBe("source=book&tag=auth&tag=well-being");
    expect(selectionFromParams(params)).toEqual(s);
  });
});

describe("sortConcepts", () => {
  it("sorts newest first, undated last", () => {
    expect(sortConcepts(all).map((c) => c.slug)).toEqual([
      "wellbeing-course",
      "happy-book",
      "auth",
      "bare",
    ]);
  });
});
