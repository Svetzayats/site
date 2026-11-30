<script lang="ts">
  import { resolve } from "$app/paths";

  const SVELTE_AUTH_URL = "https://svelte.dev/docs/kit/auth";
  const SVELTE_LOAD_AUTH_URL =
    "https://svelte.dev/docs/kit/load#Implications-for-authentication";
  const PILCROW_URL = "https://auth.pilcrowonpaper.com/";
</script>

<svelte:head>
  <title>Auth — svetzayats</title>
  <meta
    name="description"
    content="Notes on authentication: how SvelteKit handles it, and the fundamentals of sessions, tokens, hashing and storage."
  />
</svelte:head>

<div class="page">
  <a href={resolve("/cc")} class="back-link">
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"><polyline points="15 18 9 12 15 6" /></svg
    >
    Notepad
  </a>

  <header class="page-header">
    <span class="eyebrow">Exploring</span>
    <h1 class="title">Auth</h1>
    <p class="dek">
      Where authentication lives in SvelteKit, and the ideas underneath it.
    </p>
  </header>

  <!-- ── Fundamentals ──────────────────────────────── -->
  <section class="section">
    <h2 class="section-title">Fundamentals</h2>
    <p class="section-intro">
      From <a href={PILCROW_URL} target="_blank" rel="noopener"
        >Pilcrow's guide to auth</a
      > — profoundly interesting and helpful, and not a long read.
    </p>

    <div class="card-grid">
      <article class="card wide">
        <h3 class="card-title">Session</h3>
        <p class="lead">
          A <b>server-side record</b> that represents a client's ongoing
          activity within an application.
        </p>

        <div class="flow" role="img" aria-label="The server gives the client a session token; the client sends it back with every request.">
          <span class="node">Server</span>
          <div class="arrows">
            <div class="arrow right">
              <span class="label">session token</span>
              <span class="line"></span>
            </div>
            <div class="arrow left">
              <span class="label">sent with every request</span>
              <span class="line"></span>
            </div>
          </div>
          <span class="node">Client</span>
        </div>
      </article>

      <article class="card">
        <h3 class="card-title">Session token</h3>
        <ul class="idea-list">
          <li>
            Recommendation: generate a <b>session id</b> and a
            <b>session secret</b>, then combine them into one token.
          </li>
          <li>
            The secret comes from a <b>cryptographically secure</b> random
            source and is <b>hashed before storage</b> (SHA-256 is enough —
            it's long and random).
          </li>
          <li>Validate by hashing the input and comparing in constant time.</li>
        </ul>
        <p class="token" aria-label="Example token">
          <span class="token-id">u9qerabnmqwfjrig</span><span class="token-dot"
            >.</span
          ><span class="token-secret">oIGZG+9w+flpwCIb5azPgXLdmmS+86KYkQbIag/wXB8=</span>
        </p>
        <p class="token-legend">
          <span class="token-id">id</span> · <span class="token-secret">secret</span>
        </p>
      </article>

      <article class="card">
        <h3 class="card-title">Hashing passwords</h3>
        <ul class="idea-list">
          <li>Passwords <b>must be hashed</b> before storage.</li>
          <li>
            Hashing is a <b>one-way</b> transformation — unlike encryption, it
            can't be reversed.
          </li>
          <li>
            Comparing hashes should be a <b>constant-time</b> operation (no
            timing hints).
          </li>
          <li>
            The hash must be <b>salted</b> (unique random value per hash) and
            maybe <b>peppered</b> (a shared secret stored apart from the
            hashes).
          </li>
          <li>Use a password algorithm — preferably <b>Argon2id</b>.</li>
        </ul>
      </article>

      <article class="card">
        <h3 class="card-title">Rate limiting</h3>
        <ul class="idea-list">
          <li>
            Anything that hashes passwords needs strict limits — against
            brute-force guessing <b>and</b> DoS (hashing is deliberately slow).
          </li>
          <li>
            Starting point: <b>~1 attempt per minute per user</b>, as a token
            bucket (capacity 5, refill 1/min).
          </li>
        </ul>
      </article>

      <article class="card">
        <h3 class="card-title">Browser client-side storage</h3>
        <ul class="idea-list">
          <li>
            <b>Cookies</b> — sent automatically with every request (great for
            server rendering), but that's also what makes CSRF possible. Use
            <code>Secure</code>, <code>HttpOnly</code>,
            <code>SameSite</code>.
          </li>
          <li>
            <b>Web Storage APIs</b> — <code>localStorage</code> and
            <code>sessionStorage</code>: easier to use, but readable by any
            script and cleared more aggressively by browsers.
          </li>
          <li>Either way: still guard against XSS.</li>
        </ul>
      </article>

      <article class="card wide">
        <h3 class="card-title">Cross-site request forgery (CSRF)</h3>
        <p class="lead">
          An attack where a <b>malicious website sends authenticated requests</b>
          to an application the user is currently signed in to — letting the
          attacker execute unauthorized actions on their behalf.
        </p>

        <div class="split">
          <div class="split-col">
            <ul class="idea-list">
              <li>
                Possible because of the browser's <b>automatic use of the
                user's cookies</b>.
              </li>
            </ul>
            <h4 class="sub-title">Defenses</h4>
            <ul class="idea-list">
              <li>
                <code>SameSite=Strict</code> or <code>SameSite=Lax</code>
                cookies.
              </li>
              <li><b>Anti-CSRF token</b>.</li>
              <li>
                <code>Sec-Fetch-Site</code> header — <b>validate on the
                server</b>.
              </li>
            </ul>
          </div>

          <div class="split-col">
            <h4 class="sub-title">Origin vs. site</h4>
            <ul class="idea-list">
              <li>
                <b>Origin</b> — the exact domain, including subdomain.
              </li>
              <li><b>Site</b> — the root domain.</li>
            </ul>
            <table class="compare">
              <thead>
                <tr>
                  <th scope="col"></th>
                  <th scope="col">Origin</th>
                  <th scope="col">Site</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    <code>foo.example.com</code><br />
                    <code>bar.example.com</code>
                  </th>
                  <td><span class="verdict diff">different</span></td>
                  <td><span class="verdict same">same</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </article>
    </div>


  </section>

  <!-- ── SvelteKit ─────────────────────────────────── -->
  <section class="section">
    <h2 class="section-title">SvelteKit</h2>

    <div class="card-grid">
      <article class="card">
        <h3 class="card-title">Auth in the <code>handle</code> hook</h3>
        <ul class="idea-list">
          <li>Auth cookies can be checked inside the <b>handle hook</b>.</li>
          <li>
            If a user matches the provided credentials, store the user
            information in <b><code>event.locals.user</code></b>.
          </li>
          <li>
            To protect private routes, add an <b>auth guard</b> in
            <code>handle</code> that checks against a
            <b>whitelist of public routes</b>.
          </li>
          <li>
            Match <b><code>event.route.id</code></b>, not
            <code>event.url.pathname</code>: pathnames can be URL-encoded, so a
            check for <code>/admin</code> is bypassed by
            <code>/%61dmin</code>.
          </li>
          <li>
            With <b>remote functions</b>, the auth check has to run
            <b>inside the function</b> itself.
          </li>
        </ul>
        <p class="note">
          <b>Note:</b> prerendered pages and static assets are served without
          invoking <code>handle</code>, so they can't be protected this way.
        </p>
        <a class="source" href={SVELTE_AUTH_URL} target="_blank" rel="noopener"
          >svelte.dev · Auth ↗</a
        >
      </article>

      <article class="card">
        <h3 class="card-title">Auth and <code>load</code> functions</h3>
        <ul class="idea-list">
          <li>
            <b>Many routes</b> → protect them in the <b>handle hook</b>: it
            runs before any <code>load</code> function.
          </li>
          <li>
            <b>Specific route</b> → put the guard in that page's
            <code>+page.server.ts</code> <code>load</code>.
          </li>
          <li>
            Guard in <code>+layout.server.ts</code> → every child page must
            call <b><code>await parent()</code></b> before protected code.
            Layout and page loads run in parallel, and layout loads don't
            rerun on every navigation, so without it the page might not wait
            for the guard.
          </li>
        </ul>
        <a
          class="source"
          href={SVELTE_LOAD_AUTH_URL}
          target="_blank"
          rel="noopener">svelte.dev · Implications for authentication ↗</a
        >
      </article>
    </div>
  </section>
</div>

<style>
  .page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 4rem 1.5rem var(--spacing-section);
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--color-text-muted);
    margin-bottom: 2.5rem;
    transition:
      gap 0.2s ease,
      color 0.15s ease;
  }

  .back-link:hover {
    gap: 0.7rem;
    color: var(--color-accent);
    text-decoration: none;
  }

  .page-header {
    margin-bottom: 3rem;
  }

  .eyebrow {
    display: inline-block;
    background: var(--color-gray-1);
    color: var(--color-accent-high);
    padding: 0.2rem 0.55rem;
    border-radius: var(--radius-sm);
    font-size: 0.72rem;
    font-weight: 500;
    margin-bottom: 1.25rem;
  }

  .title {
    font-family: var(--font-display);
    font-weight: 500;
    font-size: clamp(2.25rem, 4.5vw, 3.25rem);
    letter-spacing: -0.02em;
    line-height: 1.1;
    margin-bottom: 0.5rem;
  }

  .dek {
    font-size: 1.1rem;
    color: var(--color-text-muted);
  }

  /* ─── Sections ─── */
  .section {
    margin-bottom: var(--spacing-section);
  }

  .section-title {
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 1.5rem;
    letter-spacing: -0.01em;
    margin-bottom: 1.25rem;
  }

  .section-intro {
    color: var(--color-text-muted);
    margin-top: -0.5rem;
    margin-bottom: 1.5rem;
  }

  /* ─── Cards ─── */
  .card-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem;
    margin-bottom: 1.5rem;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 1.75rem;
    background: var(--color-surface-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    min-width: 0;
  }

  .split {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem 2.5rem;
  }

  .split-col {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
  }

  .sub-title {
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text-soft);
    margin-top: 0.35rem;
  }

  .compare {
    border-collapse: collapse;
    font-size: 0.85rem;
    margin-top: 0.25rem;
  }

  .compare th,
  .compare td {
    padding: 0.5rem 0.9rem;
    border-bottom: 1px solid var(--color-border);
    text-align: left;
  }

  .compare thead th {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-text-muted);
  }

  .compare tbody th {
    font-weight: 400;
    line-height: 1.9;
  }

  .compare tbody tr:last-child > * {
    border-bottom: none;
  }

  .verdict {
    padding: 0.15rem 0.5rem;
    border-radius: var(--radius-sm);
    font-size: 0.78rem;
    font-weight: 600;
  }

  .verdict.diff {
    background: #fbeaef;
    color: #9b1c47;
  }

  .verdict.same {
    background: #e6f4ee;
    color: #2f6f5e;
  }

  .card.wide {
    grid-column: 1 / -1;
  }

  .card-title {
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 1.1rem;
    letter-spacing: -0.01em;
    color: var(--color-text);
  }

  .lead {
    color: var(--color-text-muted);
    font-size: 1rem;
    line-height: 1.6;
  }

  .idea-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .idea-list li {
    position: relative;
    padding-left: 1.1rem;
    color: var(--color-text-muted);
    line-height: 1.6;
    font-size: 0.95rem;
  }

  .idea-list li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.6em;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--color-accent);
  }

  b {
    color: var(--color-text);
    font-weight: 600;
  }

  code {
    font-family: var(--font-mono);
    font-size: 0.85em;
    background: var(--color-gray-1);
    color: var(--color-accent-high);
    padding: 0.1em 0.35em;
    border-radius: 4px;
  }

  .card-title code {
    font-size: 0.9em;
  }

  .note {
    padding: 0.75rem 1rem;
    border-left: 2px solid var(--color-accent);
    background: var(--color-bg);
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    font-size: 0.9rem;
    line-height: 1.55;
    color: var(--color-text-muted);
  }

  .source {
    margin-top: auto;
    font-size: 0.8rem;
    color: var(--color-text-soft);
  }

  .source:hover {
    color: var(--color-accent);
  }

  /* ─── Session flow ─── */
  .flow {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 1rem;
    max-width: 640px;
    margin-top: 0.5rem;
  }

  .node {
    padding: 0.6rem 1.1rem;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-md);
    background: var(--color-bg);
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-accent-high);
  }

  .arrows {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .arrow {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
    --arrow-color: var(--color-accent);
  }

  .arrow.left {
    --arrow-color: var(--color-gray-3);
  }

  .label {
    font-size: 0.78rem;
    font-weight: 500;
    line-height: 1.3;
    text-align: center;
    color: var(--color-text-muted);
  }

  .arrow.right .label {
    font-family: var(--font-mono);
    color: var(--color-accent-high);
  }

  .line {
    position: relative;
    width: 100%;
    height: 2px;
    background: var(--arrow-color);
  }

  .line::after {
    content: "";
    position: absolute;
    top: 50%;
    width: 8px;
    height: 8px;
    border-top: 2px solid var(--arrow-color);
    border-right: 2px solid var(--arrow-color);
  }

  .arrow.right .line::after {
    right: 0;
    transform: translateY(-50%) rotate(45deg);
  }

  .arrow.left .line::after {
    left: 0;
    transform: translateY(-50%) rotate(-135deg);
  }

  /* ─── Token ─── */
  .token {
    font-family: var(--font-mono);
    font-size: 0.8rem;
    word-break: break-all;
    padding: 0.75rem 1rem;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }

  .token-legend {
    font-size: 0.75rem;
    font-family: var(--font-mono);
    margin-top: -0.5rem;
  }

  .token-id {
    color: var(--color-accent);
    font-weight: 600;
  }

  .token-dot {
    color: var(--color-text-soft);
  }

  .token-secret {
    color: #2f6f5e;
  }

  @media (max-width: 860px) {
    .card-grid {
      grid-template-columns: 1fr;
    }

    .split {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 560px) {
    .page {
      padding-top: 2.5rem;
    }

    .card {
      padding: 1.25rem;
    }


  }
</style>
