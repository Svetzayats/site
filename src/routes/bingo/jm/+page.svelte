<script lang="ts">
  import { enhance } from '$app/forms';
  import { browser } from '$app/environment';
  import { BINGOS, type BingoDefinition } from '$lib/data/bingos';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();
  let authenticated = $derived(data.authenticated || form?.authenticated === true);

  interface CustomCard {
    id: string;
    text: string;
  }

  interface GameState {
    started: boolean;
    /** Card ids in play (chosen before start). */
    selected: string[];
    /** Card ids marked during the game. */
    marked: string[];
    /** Cards the user added on this device. */
    custom: CustomCard[];
  }

  interface Card {
    id: string;
    text: string;
    custom: boolean;
  }

  const STORAGE_PREFIX = 'bingo_state_v1:';
  const ACTIVE_TAB_KEY = 'bingo_active_tab';

  const presetId = (text: string) => `p:${text}`;

  let bingos = $derived<BingoDefinition[]>([
    ...BINGOS,
    ...(data.cards.length > 0
      ? [{ id: 'jm', name: 'General', cards: data.cards.map((c) => c.text) }]
      : []),
  ]);

  function defaultState(bingo: BingoDefinition): GameState {
    return {
      started: false,
      selected: bingo.cards.map(presetId),
      marked: [],
      custom: [],
    };
  }

  function loadState(bingo: BingoDefinition): GameState {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + bingo.id);
      if (!raw) return defaultState(bingo);
      const parsed = JSON.parse(raw) as Partial<GameState>;
      return {
        started: parsed.started === true,
        selected: Array.isArray(parsed.selected) ? parsed.selected : [],
        marked: Array.isArray(parsed.marked) ? parsed.marked : [],
        custom: Array.isArray(parsed.custom) ? parsed.custom : [],
      };
    } catch {
      return defaultState(bingo);
    }
  }

  let states = $state<Record<string, GameState>>({});
  let activeId = $state('');
  let loaded = $state(false);

  $effect(() => {
    if (!authenticated || loaded || !browser) return;
    const next: Record<string, GameState> = {};
    for (const b of bingos) next[b.id] = loadState(b);
    states = next;
    const savedTab = localStorage.getItem(ACTIVE_TAB_KEY);
    if (savedTab && bingos.some((b) => b.id === savedTab)) activeId = savedTab;
    loaded = true;
  });

  let active = $derived(bingos.find((b) => b.id === activeId) ?? bingos[0]);
  let game = $derived(active ? (states[active.id] ?? defaultState(active)) : undefined);

  let allCards = $derived<Card[]>(
    active && game
      ? [
          ...active.cards.map((text) => ({ id: presetId(text), text, custom: false })),
          ...game.custom.map((c) => ({ id: c.id, text: c.text, custom: true })),
        ]
      : [],
  );

  let selectedSet = $derived(new Set(game?.selected ?? []));
  let markedSet = $derived(new Set(game?.marked ?? []));
  let playCards = $derived(allCards.filter((c) => selectedSet.has(c.id)));

  const points = (c: Card) => (c.custom ? 2 : 1);
  let maxScore = $derived(playCards.reduce((sum, c) => sum + points(c), 0));
  let score = $derived(
    playCards.filter((c) => markedSet.has(c.id)).reduce((sum, c) => sum + points(c), 0),
  );

  function update(fn: (s: GameState) => GameState) {
    if (!active || !game) return;
    const next = fn(game);
    states[active.id] = next;
    if (browser) localStorage.setItem(STORAGE_PREFIX + active.id, JSON.stringify(next));
  }

  function toggleIn(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function selectTab(id: string) {
    activeId = id;
    editing = false;
    draft = '';
    if (browser) localStorage.setItem(ACTIVE_TAB_KEY, id);
  }

  function onCardClick(card: Card) {
    if (!game) return;
    if (game.started) {
      update((s) => ({ ...s, marked: toggleIn(s.marked, card.id) }));
    } else {
      update((s) => ({ ...s, selected: toggleIn(s.selected, card.id) }));
    }
  }

  function removeCustom(id: string) {
    update((s) => ({
      ...s,
      custom: s.custom.filter((c) => c.id !== id),
      selected: s.selected.filter((x) => x !== id),
    }));
  }

  // ── Adding a custom card ──
  let editing = $state(false);
  let draft = $state('');

  function commitDraft() {
    const text = draft.trim();
    if (!text) {
      editing = false;
      return;
    }
    const id = `c:${crypto.randomUUID()}`;
    update((s) => ({
      ...s,
      custom: [...s.custom, { id, text }],
      selected: [...s.selected, id],
    }));
    draft = '';
    editing = false;
  }

  function cancelDraft() {
    draft = '';
    editing = false;
  }

  function onDraftKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitDraft();
    } else if (e.key === 'Escape') {
      cancelDraft();
    }
  }

  function focusOnMount(node: HTMLElement) {
    node.focus();
  }

  function start() {
    if (playCards.length === 0) return;
    editing = false;
    update((s) => ({ ...s, started: true, marked: [] }));
  }

  function newGame() {
    if (!confirm('End this game and go back to choosing cards? Your score will be reset.')) return;
    update((s) => ({ ...s, started: false, marked: [] }));
  }
</script>

{#if authenticated}
  <div class="page">
    <div class="tabs" role="tablist" aria-label="Bingos">
      {#each bingos as b (b.id)}
        <button
          type="button"
          role="tab"
          class="tab"
          class:active={active?.id === b.id}
          aria-selected={active?.id === b.id}
          onclick={() => selectTab(b.id)}
        >
          {b.name}
        </button>
      {/each}
    </div>

    {#if active && game}
      <div class="header">
        <h1>{active.name}</h1>
        {#if game.started}
          <div class="score" aria-live="polite">
            <span class="score-value">{score}</span><span class="score-max">/{maxScore}</span>
          </div>
        {/if}
      </div>

      <details class="rules">
        <summary>How to play</summary>
        <ul>
          <li>Tap cards to select or unselect them, or add your own.</li>
          <li>After <em>Start</em> the cards are locked — <em>Restart</em> resets progress.</li>
          <li>
            Marked card = <strong>1 point</strong>, your own (<span class="rules-badge">✦ 2</span>)
            = <strong>2 points</strong>.
          </li>
        </ul>
      </details>

      {#if game.started}
        <div class="toolbar">
          <p class="hint">Tap a card when you hear it. Your own cards are worth 2 points.</p>
          <button type="button" class="ghost-btn" onclick={newGame}>Restart</button>
        </div>

        <div class="grid">
          {#each playCards as card (card.id)}
            <button
              type="button"
              class="card play"
              class:custom={card.custom}
              class:marked={markedSet.has(card.id)}
              aria-pressed={markedSet.has(card.id)}
              onclick={() => onCardClick(card)}
            >
              {#if card.custom}<span class="badge" aria-label="2 points">✦ 2</span>{/if}
              <span class="card-text">{card.text}</span>
              {#if markedSet.has(card.id)}
                <span class="check" aria-hidden="true">✓</span>
              {/if}
            </button>
          {/each}
        </div>
      {:else}
        <div class="toolbar">
          <p class="hint">
            Pick the cards you want to play with, or add your own. {playCards.length} selected.
          </p>
          <button
            type="button"
            class="start-btn"
            disabled={playCards.length === 0}
            onclick={start}
          >
            Start
          </button>
        </div>

        <div class="grid">
          {#each allCards as card (card.id)}
            <div class="card-wrap">
              <button
                type="button"
                class="card setup"
                class:custom={card.custom}
                class:selected={selectedSet.has(card.id)}
                aria-pressed={selectedSet.has(card.id)}
                onclick={() => onCardClick(card)}
              >
                {#if card.custom}<span class="badge" aria-label="2 points">✦ 2</span>{/if}
                <span class="card-text">{card.text}</span>
                {#if selectedSet.has(card.id)}
                  <span class="check" aria-hidden="true">✓</span>
                {/if}
              </button>
              {#if card.custom}
                <button
                  type="button"
                  class="remove"
                  aria-label={`Delete card “${card.text}”`}
                  onclick={() => removeCustom(card.id)}>×</button
                >
              {/if}
            </div>
          {/each}

          {#if editing}
            <div class="card draft">
              <textarea
                bind:value={draft}
                use:focusOnMount
                onkeydown={onDraftKeydown}
                placeholder="Your phrase…"
                rows="3"
                maxlength="80"
              ></textarea>
              <div class="draft-actions">
                <button type="button" class="ghost-btn small" onclick={cancelDraft}>Cancel</button>
                <button
                  type="button"
                  class="start-btn small"
                  disabled={!draft.trim()}
                  onclick={commitDraft}>Add</button
                >
              </div>
            </div>
          {:else}
            <button type="button" class="card empty" onclick={() => (editing = true)}>
              <span class="plus" aria-hidden="true">+</span>
              <span class="card-text">Add your own</span>
            </button>
          {/if}
        </div>
      {/if}
    {/if}
  </div>
{:else}
  <div class="wrap">
    <form method="POST" action="?/login" use:enhance class="login-form">
      {#if form?.error}
        <p class="error">{form.error}</p>
      {/if}
      <label>
        Password
        <input type="password" name="password" autofocus />
      </label>
      <button type="submit">Enter</button>
    </form>
  </div>
{/if}

<style>
  /* ── Auth form ── */
  .wrap {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 60vh;
  }

  .login-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
    max-width: 320px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: 0.875rem;
    color: var(--color-text-muted);
  }

  input {
    padding: 0.6rem 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 1rem;
    font-family: var(--font-sans);
    background: var(--color-bg);
    color: var(--color-text);
  }

  input:focus {
    outline: 2px solid var(--color-accent);
    outline-offset: -1px;
  }

  .login-form button {
    padding: 0.6rem 1rem;
    background: var(--color-accent);
    color: #fff;
    border: none;
    border-radius: var(--radius-sm);
    font-size: 0.95rem;
    font-weight: 500;
    cursor: pointer;
  }

  .login-form button:hover {
    background: var(--color-accent-high);
  }

  .error {
    font-size: 0.875rem;
    color: #dc2626;
  }

  /* ── Layout ── */
  .page {
    --custom-from: var(--color-accent);
    --custom-to: #d946ef;
    max-width: 760px;
    margin: 0 auto;
    padding: 2rem 1rem 4rem;
  }

  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-bottom: 1.5rem;
  }

  .tab {
    padding: 0.35rem 0.85rem;
    font-family: var(--font-sans);
    font-size: 0.8rem;
    font-weight: 500;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .tab:hover {
    color: var(--color-text);
  }

  .tab.active {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: #fff;
  }

  .header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 0.75rem;
  }

  h1 {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 0;
  }

  .score {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .score-value {
    font-size: 2rem;
    font-weight: 800;
    color: var(--color-accent);
  }

  .score-max {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text-muted);
  }

  .rules {
    margin-bottom: 1.25rem;
    padding: 0.75rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    line-height: 1.5;
    color: var(--color-text-muted);
  }

  .rules summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--color-text);
  }

  .rules ul {
    margin: 0.6rem 0 0;
    padding-left: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .rules strong {
    color: var(--color-text);
  }

  .rules-badge {
    font-size: 0.75rem;
    font-weight: 700;
    background: linear-gradient(135deg, var(--custom-from), var(--custom-to));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1.25rem;
  }

  .hint {
    margin: 0;
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }

  .start-btn {
    padding: 0.5rem 1.4rem;
    background: var(--color-accent);
    color: #fff;
    border: none;
    border-radius: var(--radius-sm);
    font-family: var(--font-sans);
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .start-btn:hover:not(:disabled) {
    background: var(--color-accent-high);
  }

  .start-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ghost-btn {
    padding: 0.4rem 0.9rem;
    font-size: 0.8rem;
    font-family: var(--font-sans);
    background: transparent;
    color: var(--color-text-muted);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    cursor: pointer;
    white-space: nowrap;
    transition: color 0.15s, border-color 0.15s;
  }

  .ghost-btn:hover {
    color: var(--color-text);
    border-color: var(--color-text-muted);
  }

  .small {
    padding: 0.3rem 0.7rem;
    font-size: 0.78rem;
  }

  /* ── Cards ── */
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 0.75rem;
  }

  .card-wrap {
    position: relative;
    display: flex;
  }

  .card-wrap > .card {
    flex: 1;
  }

  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100px;
    padding: 1rem;
    background: var(--color-bg);
    border: 1.5px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-family: var(--font-sans);
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--color-text);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s, color 0.15s, opacity 0.15s;
    user-select: none;
  }

  .card:hover {
    border-color: var(--color-accent);
  }

  .card-text {
    line-height: 1.3;
  }

  .check {
    position: absolute;
    top: 0.4rem;
    right: 0.55rem;
    font-size: 0.75rem;
    opacity: 0.85;
  }

  /* Setup phase: selected vs. not */
  .card.setup:not(.selected) {
    border-style: dashed;
    color: var(--color-text-muted);
    opacity: 0.6;
  }

  .card.setup.selected {
    border-color: var(--color-accent);
    background: color-mix(in srgb, var(--color-accent) 8%, var(--color-bg));
  }

  .card.setup.selected .check {
    color: var(--color-accent);
  }

  /* Play phase: marked */
  .card.play.marked {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: #fff;
  }

  /* User-created cards: gradient border + sparkle badge */
  .card.custom {
    border-color: transparent;
    border-style: solid;
    background:
      linear-gradient(var(--color-bg), var(--color-bg)) padding-box,
      linear-gradient(135deg, var(--custom-from), var(--custom-to)) border-box;
  }

  .card.custom.setup.selected {
    background:
      linear-gradient(
          color-mix(in srgb, var(--custom-to) 8%, var(--color-bg)),
          color-mix(in srgb, var(--custom-to) 8%, var(--color-bg))
        )
        padding-box,
      linear-gradient(135deg, var(--custom-from), var(--custom-to)) border-box;
  }

  .card.custom.setup.selected .check {
    color: var(--custom-to);
  }

  .card.custom.play.marked {
    border-color: transparent;
    background: linear-gradient(135deg, var(--custom-from), var(--custom-to)) border-box;
    color: #fff;
  }

  .badge {
    position: absolute;
    top: 0.35rem;
    left: 0.45rem;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    background: linear-gradient(135deg, var(--custom-from), var(--custom-to));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .card.custom.play.marked .badge {
    background: none;
    color: #fff;
    opacity: 0.9;
  }

  .remove {
    position: absolute;
    bottom: 0.25rem;
    right: 0.3rem;
    width: 1.4rem;
    height: 1.4rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--color-text-muted);
    font-size: 1rem;
    line-height: 1;
    cursor: pointer;
  }

  .remove:hover {
    color: #dc2626;
    background: color-mix(in srgb, #dc2626 10%, transparent);
  }

  /* Empty "add" card */
  .card.empty {
    border-style: dashed;
    color: var(--color-text-muted);
    gap: 0.25rem;
  }

  .card.empty:hover {
    color: var(--color-accent);
  }

  .plus {
    font-size: 1.5rem;
    font-weight: 300;
    line-height: 1;
  }

  .card.draft {
    cursor: default;
    gap: 0.5rem;
    padding: 0.6rem;
    border-color: var(--color-accent);
  }

  .card.draft textarea {
    width: 100%;
    resize: none;
    border: none;
    background: transparent;
    color: var(--color-text);
    font-family: var(--font-sans);
    font-size: 0.875rem;
    font-weight: 500;
    text-align: center;
    line-height: 1.3;
  }

  .card.draft textarea:focus {
    outline: none;
  }

  .draft-actions {
    display: flex;
    gap: 0.35rem;
  }

  @media (max-width: 520px) {
    .toolbar {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
