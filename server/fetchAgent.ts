/**
 * Jolpica's bot filter refuses (403) requests that carry Node's default User-Agent, which is what
 * the server's fetch sends; browsers send their own, so the site itself is fine. Imported first by
 * every Vercel Function: from then on, server requests without a User-Agent get a plain one.
 * Server only: this file never reaches the browser.
 */
const AGENT = 'race-alerts/1.0';

type Fetch = typeof globalThis.fetch & { withAgent?: true };

const original = globalThis.fetch as Fetch;
if (!original.withAgent) {
  const withAgent: Fetch = (input, init) => {
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    if (!headers.has('user-agent')) headers.set('User-Agent', AGENT);
    return original(input, { ...init, headers });
  };
  withAgent.withAgent = true;
  globalThis.fetch = withAgent;
}

export {};
