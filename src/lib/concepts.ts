/**
 * Concepts ("cc/") registry.
 *
 * Every page under `src/routes/cc/<slug>/` can describe itself with a sibling
 * `meta.ts` that default-exports a `ConceptMeta`. Those files are discovered
 * automatically — adding a new concept page means adding the route folder and
 * its `meta.ts`, nothing else.
 *
 * Taxonomy (all optional):
 *   - sources:    what the material is (book, course, anime…) — fixed list
 *   - categories: broad area (development, cognitive psychology…) — free-form
 *   - tags:       specific topics (auth, well-being, children of time…) — free-form
 */

import type { Pathname } from "$app/types";

export const SOURCE_TYPES = [
  "book",
  "course",
  "anime",
  "movie",
  "series",
  "article",
  "paper",
  "video",
  "podcast",
  "talk",
  "game",
  "docs",
  "experience",
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export interface ConceptMeta {
  title: string;
  description?: string;
  /** Path under /static (e.g. "/images/cc/foo.webp") or absolute URL. */
  image?: string;
  imageAlt?: string;
  /** ISO date (YYYY-MM-DD); used for sorting, newest first. */
  date?: string;
  sources?: SourceType[];
  categories?: string[];
  tags?: string[];
  /** Hide from the /cc index without deleting the page. */
  draft?: boolean;
}

export interface Concept extends Required<
  Pick<ConceptMeta, "sources" | "categories" | "tags">
> {
  slug: string;
  /** Route of the concept page, e.g. "/cc/the-culture-map". */
  href: Pathname;
  title: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  date?: string;
}

export type Facet = "source" | "category" | "tag";
export const FACETS: readonly Facet[] = ["source", "category", "tag"];

export type Selection = Record<Facet, ReadonlySet<string>>;

const norm = (s: string) => s.trim().toLowerCase();
const uniq = (xs: string[]) => [...new Set(xs.map(norm).filter(Boolean))];

export function toConcept(slug: string, meta: ConceptMeta): Concept {
  return {
    slug,
    // Slugs come from real route folders (see the glob below), so this is a
    // valid path even though TS can't prove it from a string.
    href: `/cc/${slug}` as Pathname,
    title: meta.title,
    description: meta.description,
    image: meta.image,
    imageAlt: meta.imageAlt,
    date: meta.date,
    sources: uniq(meta.sources ?? []) as SourceType[],
    categories: uniq(meta.categories ?? []),
    tags: uniq(meta.tags ?? []),
  };
}

export function sortConcepts(concepts: Concept[]): Concept[] {
  return [...concepts].sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    return a.title.localeCompare(b.title);
  });
}

function valuesOf(concept: Concept, facet: Facet): readonly string[] {
  if (facet === "source") return concept.sources;
  if (facet === "category") return concept.categories;
  return concept.tags;
}

/**
 * Within one facet selections are OR-ed ("book OR course"),
 * across facets they are AND-ed ("(book OR course) AND happiness").
 * An empty facet does not filter.
 */
function matches(concept: Concept, selection: Selection): boolean {
  return FACETS.every((facet) => {
    const selected = selection[facet];
    if (selected.size === 0) return true;
    return valuesOf(concept, facet).some((v) => selected.has(v));
  });
}

export function filterConcepts(
  concepts: Concept[],
  selection: Selection,
): Concept[] {
  return concepts.filter((c) => matches(c, selection));
}

export function selectionFromParams(params: URLSearchParams): Selection {
  return {
    source: new Set(params.getAll("source").map(norm)),
    category: new Set(params.getAll("category").map(norm)),
    tag: new Set(params.getAll("tag").map(norm)),
  };
}

export function selectionToParams(selection: Selection): URLSearchParams {
  const params = new URLSearchParams();
  for (const facet of FACETS) {
    for (const v of [...selection[facet]].sort()) params.append(facet, v);
  }
  return params;
}

const modules = import.meta.glob<ConceptMeta>("/src/routes/cc/*/meta.ts", {
  eager: true,
  import: "default",
});

export function getConcepts(): Concept[] {
  const concepts = Object.entries(modules)
    .filter(([, meta]) => !meta.draft)
    .map(([path, meta]) => {
      const slug = path.split("/").at(-2)!;
      return toConcept(slug, meta);
    });
  return sortConcepts(concepts);
}
