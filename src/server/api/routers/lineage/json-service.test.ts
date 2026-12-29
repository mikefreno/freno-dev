/**
 * LINE-83: every Lineage JSON route must report a version for every file it
 * serves, and those versions must be the dates recorded in the manifest that
 * was synced out of the app bundle with the data itself.
 *
 * The client only replaces its bundled copy when the server reports a version
 * strictly newer than the one it cached and at least as new as its own bundle
 * (`utility/contentVersioning.ts` in the Lineage repo). A missing or
 * hand-written version is therefore not a cosmetic problem: it either strands
 * installed builds on old content or lets a stale server clobber a new bundle.
 */

import { describe, it, expect, mock } from "bun:test";

import contentManifest from "~/lineage-json/manifest-route/contentManifest.json";

// The router module pulls in the tRPC context (analytics, auth), which reads
// `~/env/server` at import time. Mock it before importing the router — same
// pattern as `auth.test.ts`. None of these values are used: the JSON routes are
// public and read nothing but the bundled files.
mock.module("~/env/server", () => ({
  env: {
    NODE_ENV: "test",
    TURSO_DB_URL: "libsql://test.turso.io",
    TURSO_DB_TOKEN: "test-token",
    TURSO_LINEAGE_URL: "libsql://lineage-test.turso.io",
    TURSO_LINEAGE_TOKEN: "test-token",
    TURSO_DB_API_TOKEN: "test-token",
    LINEAGE_JWT_SECRET: "lineage-secret-value-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
  },
  validateServerEnv: () => ({}),
  isMissingEnvVar: () => false,
  getMissingEnvVars: () => []
}));

const { lineageJsonServiceRouter } = await import("./json-service");

/** The routes read no context, so an empty one is enough to call them. */
const caller = lineageJsonServiceRouter.createCaller(
  {} as Parameters<typeof lineageJsonServiceRouter.createCaller>[0]
);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Payload keys that are not versioned content: the status flag, the version map
 * itself, and `enemies` — the legacy alias kept beside the file-named `enemy`
 * key the client reads.
 */
const NON_CONTENT_KEYS = new Set(["ok", "versions", "enemies"]);

const routes = [
  ["attack-route", () => caller.attacks()],
  ["conditions-route", () => caller.conditions()],
  ["dungeon-route", () => caller.dungeons()],
  ["enemy-route", () => caller.enemies()],
  ["item-route", () => caller.items()],
  ["misc-route", () => caller.misc()],
  ["quest-event-route", () => caller.quest_events()]
] as const;

describe("lineage json service versions", () => {
  for (const [manifestRoute, call] of routes) {
    it(`${manifestRoute} reports the manifest version of every file it serves`, async () => {
      const payload = (await call()) as Record<string, unknown>;
      const expected = contentManifest[manifestRoute] as Record<string, string>;

      expect(payload.ok).toBe(true);
      expect(payload.versions).toEqual(expected);

      const contentKeys = Object.keys(payload).filter(
        (key) => !NON_CONTENT_KEYS.has(key)
      );
      expect(contentKeys.length).toBeGreaterThan(0);
      // Every served file is versioned, and every version names a served file.
      expect(contentKeys.sort()).toEqual(Object.keys(expected).sort());

      for (const version of Object.values(expected)) {
        expect(version).toMatch(ISO_DATE);
      }
    });
  }

  it("serves enemy data under the file-named key the client reads", async () => {
    const payload = await caller.enemies();

    expect(Array.isArray(payload.enemy)).toBe(true);
    expect(payload.enemy).toBe(payload.enemies);
  });

  it("serves the item content LINE-82 added", async () => {
    const payload = await caller.items();
    const junkNames = (payload.junk as { name: string }[]).map(
      (entry) => entry.name
    );

    expect(junkNames).toContain("spell scroll");
    expect(junkNames).toContain("master tome");
  });
});
