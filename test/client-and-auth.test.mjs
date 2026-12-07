import test from "node:test";
import assert from "node:assert/strict";

import {
  ATELIER_OAUTH_CONFIG,
  authorizeAtelierAccount,
  exchangeAuthorizationCode,
  refreshAccessToken,
} from "../src/lib/auth.ts";
import {
  AtelierRaycastClient,
  WORKSPACE_OPTIONS,
  assertTrustedAtelierUrl,
  buildStudioModuleUrl,
  isLocalHubWorkspace,
  sanitizeHubPort,
} from "../src/lib/client.ts";
import {
  formatProgressMeter,
  isValidHttpUrl,
  parseCommaTags,
  workspaceDisplayName,
} from "../src/lib/format.ts";

test("assertTrustedAtelierUrl allows only atelier.irakozehornet.com HTTPS and 127.0.0.1 HTTP loopback", () => {
  assert.equal(
    assertTrustedAtelierUrl("https://atelier.irakozehornet.com/v1/capture"),
    "https://atelier.irakozehornet.com/v1/capture"
  );
  assert.equal(
    assertTrustedAtelierUrl("http://127.0.0.1:47821/v1/health"),
    "http://127.0.0.1:47821/v1/health"
  );
  assert.throws(() => assertTrustedAtelierUrl("http://atelier.irakozehornet.com/v1/capture"), /Untrusted/);
  assert.throws(() => assertTrustedAtelierUrl("https://attacker.example/v1/capture"), /Untrusted/);
  assert.throws(() => assertTrustedAtelierUrl("http://169.254.169.254/latest/meta-data"), /Untrusted/);
  assert.throws(() => assertTrustedAtelierUrl("http://127.0.0.1/v1/health"), /Untrusted/);
  assert.throws(() => assertTrustedAtelierUrl("http://127.0.0.1:80/v1/health"), /Untrusted/);
  assert.throws(() => assertTrustedAtelierUrl("http://127.0.0.1:443/v1/health"), /Untrusted/);
  assert.throws(() => assertTrustedAtelierUrl("https://user:pass@atelier.irakozehornet.com/v1/capture"), /credentials/i);
  assert.throws(() => assertTrustedAtelierUrl("http://user:pass@127.0.0.1:47821/v1/health"), /credentials/i);
});

test("sanitizeHubPort enforces safe port bounds and defaults to 47821", () => {
  assert.equal(sanitizeHubPort("47821"), 47821);
  assert.equal(sanitizeHubPort("49000"), 49000);
  assert.equal(sanitizeHubPort("80"), 47821);
  assert.equal(sanitizeHubPort("99999"), 47821);
  assert.equal(sanitizeHubPort("not-a-port"), 47821);
});

test("OAuth PKCE flow authorizes against shop.irakozehornet.com, exchanges code, and refreshes expired tokens", async () => {
  let savedTokens = null;
  const mockPkce = {
    async getTokens() {
      return savedTokens;
    },
    async setTokens(t) {
      savedTokens = {
        accessToken: t.access_token,
        refreshToken: t.refresh_token,
        expiresIn: t.expires_in,
        isExpired: () => false,
      };
    },
    async removeTokens() {
      savedTokens = null;
    },
    async authorizationRequest(opts) {
      assert.equal(opts.endpoint, ATELIER_OAUTH_CONFIG.authorizeEndpoint);
      return {
        codeVerifier: "pkce_verifier_1234567890",
        state: "state_abc",
        redirectURI: "https://raycast.com/redirect",
        toURL: () => `${opts.endpoint}?client_id=${opts.clientId}`,
      };
    },
    async authorize() {
      return { authorizationCode: "code_xyz" };
    },
  };

  const seenBodies = [];
  const mockFetch = async (url, init) => {
    assert.equal(url, ATELIER_OAUTH_CONFIG.tokenEndpoint);
    seenBodies.push(JSON.parse(init.body));
    return {
      ok: true,
      status: 200,
      json: async () => ({
        access_token: seenBodies.length === 1 ? "tok_initial" : "tok_refreshed",
        refresh_token: "rt_keep",
        expires_in: 3600,
      }),
    };
  };

  const tok1 = await authorizeAtelierAccount(mockPkce, mockFetch);
  assert.equal(tok1, "tok_initial");
  assert.equal(seenBodies[0].grant_type, "authorization_code");
  assert.equal(seenBodies[0].code_verifier, "pkce_verifier_1234567890");

  // Reuses non-expired cached token
  const tokCached = await authorizeAtelierAccount(mockPkce, mockFetch);
  assert.equal(tokCached, "tok_initial");
  assert.equal(seenBodies.length, 1);

  // Refreshes when expired
  savedTokens.isExpired = () => true;
  const tokRefreshed = await authorizeAtelierAccount(mockPkce, mockFetch);
  assert.equal(tokRefreshed, "tok_refreshed");
  assert.equal(seenBodies[1].grant_type, "refresh_token");

  // Direct helper exports work independently
  const directEx = await exchangeAuthorizationCode({
    code: "c1",
    codeVerifier: "v1",
    redirectUri: "https://raycast.com/redirect",
    fetchImpl: mockFetch,
  });
  assert.ok(directEx.access_token);
  const directRef = await refreshAccessToken({ refreshToken: "rt_keep", fetchImpl: mockFetch });
  assert.ok(directRef.access_token);
});

test("AtelierRaycastClient routes Cloud vs Local Hub requests with proper headers", async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, provider: init.headers["X-Atelier-Workspace"], created: true }),
    };
  };

  const client = new AtelierRaycastClient({
    preferences: {
      transportMode: "auto",
      primaryWorkspace: "notion",
      hubPort: "47821",
      hubToken: "local_hub_token_123",
      demoMode: false,
    },
    getAccessToken: async () => "oauth_jwt_abc",
    fetchImpl: mockFetch,
  });

  await client.capture({
    kind: "task",
    targetProvider: "notion",
    text: "Ship Raycast extension tomorrow !high",
  });
  assert.equal(calls[0].url, "https://atelier.irakozehornet.com/v1/capture");
  assert.equal(calls[0].init.headers.Authorization, "Bearer oauth_jwt_abc");
  assert.equal(calls[0].init.headers["X-Atelier-Workspace"], "notion");

  await client.capture({
    kind: "memo",
    targetProvider: "obsidian",
    text: "Captured into Obsidian via Hub",
  });
  assert.equal(calls[1].url, "http://127.0.0.1:47821/v1/capture");
  assert.equal(calls[1].init.headers["X-Atelier-Hub-Token"], "local_hub_token_123");
  assert.equal(calls[1].init.headers.Authorization, undefined);
});

test("Reviewer Demo Mode serves all 9 modules + Aperture cleanly offline", async () => {
  const offlineFetch = async () => {
    throw new Error("ECONNREFUSED");
  };
  const client = new AtelierRaycastClient({
    preferences: {
      transportMode: "auto",
      primaryWorkspace: "evernote",
      demoMode: true,
    },
    fetchImpl: offlineFetch,
  });

  const cap = await client.capture({
    kind: "bookmark",
    targetProvider: "evernote",
    url: "https://example.org",
    title: "Example",
  });
  assert.equal(cap.ok, true);
  assert.equal(cap.provider, "evernote");

  const hits = await client.searchWorkspace("meditations");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, "book");

  const cockpit = await client.getTodaysCockpit();
  assert.ok(cockpit.nextMoves.length >= 2);
  assert.ok(cockpit.idealWeekFrames.length >= 2);

  const sprint = await client.startFocusSprint({
    durationMin: 25,
    label: "Writing Block",
    apertureEnabled: true,
    aperturePreset: "copper",
  });
  assert.equal(sprint.ok, true);
  assert.equal(sprint.aperturePreset, "copper");

  const pipeline = await client.listContentPipeline();
  assert.ok(pipeline.length >= 4);

  const books = await client.listReadingRoom();
  assert.ok(books.length >= 3);

  const stats = await client.getProfileStats();
  assert.equal(stats.hubStatus.reachable, false);
  assert.ok(stats.galleryBoards.length >= 2);
});

test("Display helpers and workspace catalog remain consistent", () => {
  assert.equal(WORKSPACE_OPTIONS.length, 12);
  assert.equal(isLocalHubWorkspace("obsidian"), true);
  assert.equal(isLocalHubWorkspace("apple-notes"), true);
  assert.equal(isLocalHubWorkspace("notion"), false);
  assert.equal(workspaceDisplayName("notion"), "Notion");
  assert.deepEqual(parseCommaTags("#craft, reading  #systems"), ["craft", "reading", "systems"]);
  assert.equal(isValidHttpUrl("https://atelier.irakozehornet.com"), true);
  assert.equal(isValidHttpUrl("javascript:alert(1)"), false);
  assert.equal(formatProgressMeter(60), "██████░░░░ 60%");
  assert.equal(
    buildStudioModuleUrl("notion", "books"),
    "https://atelier.irakozehornet.com/app/notion?tab=books"
  );
});
