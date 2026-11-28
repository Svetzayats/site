<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import ConceptCard from "$lib/components/ConceptCard.svelte";
  import {
    FACETS,
    filterConcepts,
    getConcepts,
    selectionFromParams,
    selectionToParams,
    type Facet,
  } from "$lib/concepts";

  const concepts = getConcepts();

  // The URL is the source of truth, so filtered views are shareable.
  const selection = $derived(selectionFromParams(page.url.searchParams));
  const results = $derived(filterConcepts(concepts, selection));
  const active = $derived(
    FACETS.flatMap((facet) =>
      [...selection[facet]].map((value) => ({ facet, value })),
    ),
  );

  function navigate(params: URLSearchParams) {
    const query = params.toString();
    goto(resolve(query ? `/cc?${query}` : "/cc"), {
      replaceState: true,
      noScroll: true,
      keepFocus: true,
    });
  }

  function toggle(facet: Facet, value: string) {
    const current = [...selection[facet]];
    const values = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    navigate(selectionToParams({ ...selection, [facet]: new Set(values) }));
  }

  function clearAll() {
    navigate(new URLSearchParams());
  }

  const formatActive = (facet: Facet, v: string) =>
    facet === "tag" ? `#${v}` : v;
</script>

<svelte:head>
  <title>Concepts — svetzayats</title>
  <meta
    name="description"
    content="Concepts I explore — from auth in software to happiness research — collected from books, courses, anime and more."
  />
</svelte:head>

<div class="page">
  <header class="page-header">
    <h1>Ideas I'm exploring</h1>
    <p class="subtitle">
      Rough outlines rather than finished pieces — my attempts to catch what
      stuck with me from books, courses, anime and films. Closer to personal
      notes, so expect things to be fragmented and a bit abrupt.
    </p>
  </header>

  {#if concepts.length > 0}
    <div class="status" aria-live="polite">
      {#if active.length > 0}
        <ul class="active">
          {#each active as { facet, value } (facet + value)}
            <li>
              <button
                type="button"
                class="active-chip"
                aria-label={`Remove filter ${value}`}
                onclick={() => toggle(facet, value)}
              >
                {formatActive(facet, value)} <span aria-hidden="true">×</span>
              </button>
            </li>
          {/each}
        </ul>
        <button type="button" class="clear" onclick={clearAll}>Clear all</button>
      {/if}
    </div>
  {/if}

  {#if concepts.length === 0}
    <p class="empty">Nothing here yet — check back soon.</p>
  {:else if results.length === 0}
    <div class="empty">
      <p>No concepts match all of these filters.</p>
      <button type="button" class="clear" onclick={clearAll}>Clear filters</button>
    </div>
  {:else}
    <ul class="masonry">
      {#each results as concept (concept.slug)}
        <li class="masonry-item">
          <ConceptCard {concept} {selection} onToggle={toggle} />
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .page {
    max-width: 1120px;
    margin: 0 auto;
    padding: 0 1.5rem;
  }

  .page-header {
    padding-block: 3rem 2rem;
  }

  .page-header h1 {
    font-size: 2rem;
    font-weight: 600;
    letter-spacing: -0.03em;
  }

  .subtitle {
    margin-top: 0.5rem;
    color: var(--color-text-muted);
    font-size: 1rem;
  }


  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    min-height: 2rem;
    margin-block-end: 1.25rem;
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }

  .active {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .active-chip {
    padding: 0.1rem 0.55rem;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-lg);
    background: var(--color-accent-low);
    color: var(--color-accent-high);
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;
  }

  .clear {
    padding: 0;
    border: none;
    background: none;
    color: var(--color-accent);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
  }

  .clear:hover {
    text-decoration: underline;
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    padding-block: 3rem;
    color: var(--color-text-muted);
  }

  /* Masonry via CSS columns: cards keep their natural height, so image,
     text-only and long/short cards pack together without gaps. */
  .masonry {
    list-style: none;
    columns: 3 280px;
    column-gap: 1rem;
  }

  .masonry-item {
    break-inside: avoid;
    margin-bottom: 1rem;
  }
</style>
