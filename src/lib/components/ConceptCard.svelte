<script lang="ts">
  import { resolve } from "$app/paths";
  import type { Concept, Facet, Selection } from "$lib/concepts";

  interface Props {
    concept: Concept;
    selection: Selection;
    onToggle: (facet: Facet, value: string) => void;
  }

  let { concept, selection, onToggle }: Props = $props();

  // If the image 404s or fails, fall back to the text-only card.
  let imageFailed = $state(false);
  const showImage = $derived(Boolean(concept.image) && !imageFailed);

  // Stable per-concept tint for text-only cards, so a wall of them isn't flat.
  const TINTS = ["#f5eafb", "#eaf0fb", "#eaf7f1", "#fbf3e6", "#fbeaef", "#eef0f7"];
  const tint = $derived(
    TINTS[
      [...concept.slug].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) %
        TINTS.length
    ],
  );

  const chips = $derived([
    ...concept.sources.map((v) => ({ facet: "source" as const, value: v })),
    ...concept.categories.map((v) => ({ facet: "category" as const, value: v })),
    ...concept.tags.map((v) => ({ facet: "tag" as const, value: v })),
  ]);
</script>

<article class="card" class:no-image={!showImage} style:--tint={tint}>
  {#if showImage}
    <img
      class="cover"
      src={concept.image}
      alt={concept.imageAlt ?? ""}
      loading="lazy"
      decoding="async"
      onerror={() => (imageFailed = true)}
    />
  {/if}

  <div class="body">
    <h2 class="title">
      <a class="card-link" href={resolve(concept.href)}>
        {concept.title}
      </a>
    </h2>

    {#if concept.description}
      <p class="description">{concept.description}</p>
    {/if}

    {#if chips.length > 0}
      <ul class="chips" aria-label="Topics">
        {#each chips as { facet, value } (facet + value)}
          {@const active = selection[facet].has(value)}
          <li>
            <button
              type="button"
              class="chip {facet}"
              class:active
              aria-pressed={active}
              title={active ? `Remove filter “${value}”` : `Filter by “${value}”`}
              onclick={() => onToggle(facet, value)}
            >
              {facet === "tag" ? "#" : ""}{value}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</article>

<style>
  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    overflow: hidden;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease,
      transform 0.15s ease;
  }

  .card:hover {
    border-color: var(--color-accent);
    box-shadow: 0 6px 20px rgba(167, 0, 195, 0.1);
    transform: translateY(-2px);
  }

  .card:focus-within {
    border-color: var(--color-accent);
  }

  .card.no-image {
    background: var(--tint);
    border-color: color-mix(in srgb, var(--tint) 60%, var(--color-border));
  }

  .cover {
    width: 100%;
    height: auto;
    background: var(--color-surface);
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 1rem 1.25rem 1.25rem;
  }

  .no-image .body {
    padding-top: 0.9rem;
  }


  .title {
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
  }

  .no-image .title {
    font-size: 1.25rem;
  }

  .card-link {
    color: var(--color-text);
  }

  .card-link:hover {
    text-decoration: none;
  }

  /* Whole card is clickable; chips sit above this overlay. */
  .card-link::after {
    content: "";
    position: absolute;
    inset: 0;
  }

  .card-link:focus-visible {
    outline: none;
  }

  .card:has(.card-link:focus-visible) {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
  }

  .description {
    font-size: 0.9rem;
    line-height: 1.55;
    color: var(--color-text-muted);
  }

  .chips {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-top: 0.25rem;
  }

  .chip {
    position: relative;
    z-index: 1;
    padding: 0.12rem 0.5rem;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: var(--color-gray-1);
    color: var(--color-accent-high);
    font: inherit;
    font-size: 0.74rem;
    line-height: 1.5;
    cursor: pointer;
    transition:
      border-color 0.15s ease,
      background 0.15s ease;
  }

  .no-image .chip {
    background: rgba(255, 255, 255, 0.7);
  }

  .chip.category {
    font-weight: 600;
  }

  .chip:hover {
    border-color: var(--color-accent-low);
  }

  .chip.active {
    background: var(--color-accent-low);
    border-color: var(--color-accent);
  }
</style>
