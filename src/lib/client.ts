/**
 * Strictly thin HTTP client for the Official Raycast Store extension.
 *
 * Security & IP invariants:
 *   - ZERO proprietary domain engines (NLP, recurrence, sync, crypto, EPUB) in this repo.
 *   - Permits ONLY https://atelier.irakozehornet.com/v1/* (Cloud OAuth PKCE) or
 *     http://127.0.0.1:<port>/v1/* (local Atelier Hub loopback).
 *   - Rejects all untrusted hosts, protocols, and invalid loopback ports.
 */

import type {
  AperturePresetId,
  ContentPipelineEntry,
  ExtensionPreferences,
  FocusSprintResponse,
  HubHealthResponse,
  ProfileStatsResponse,
  ReadingRoomBook,
  RoutedCapturePayload,
  RoutedCaptureResponse,
  TodaysCockpitResponse,
  WorkspaceOption,
  WorkspaceProviderId,
  WorkspaceSearchHit,
} from "./types.ts";
import {
  getDemoCockpit,
  getDemoContentPipeline,
  getDemoProfileStats,
  getDemoReadingRoom,
  getDemoSearchHits,
} from "./demo.ts";

export const CLOUD_API_BASE = "https://atelier.irakozehornet.com/v1";
export const STUDIO_WEB_ORIGIN = "https://atelier.irakozehornet.com";
export const DEFAULT_HUB_PORT = 47821;

export const WORKSPACE_OPTIONS: readonly WorkspaceOption[] = Object.freeze([
  { id: "notion", label: "Notion", transport: "cloud" },
  { id: "obsidian", label: "Obsidian (Atelier Hub)", transport: "hub" },
  { id: "evernote", label: "Evernote", transport: "cloud" },
  { id: "logseq", label: "Logseq (Atelier Hub)", transport: "hub" },
  { id: "joplin", label: "Joplin (Atelier Hub)", transport: "hub" },
  { id: "siyuan", label: "SiYuan (Atelier Hub)", transport: "hub" },
  { id: "apple-notes", label: "Apple Notes (macOS Hub)", transport: "hub" },
  { id: "bear", label: "Bear (macOS Hub)", transport: "hub" },
  { id: "capacities", label: "Capacities", transport: "cloud" },
  { id: "craft", label: "Craft", transport: "cloud" },
  { id: "todoist", label: "Todoist", transport: "cloud" },
  { id: "google-calendar", label: "Google Calendar", transport: "cloud" },
]);

const HUB_PROVIDER_SET = new Set<string>(
  WORKSPACE_OPTIONS.filter((w) => w.transport === "hub").map((w) => w.id)
);

/**
 * Parse and validate loopback Hub port (1024..65535, defaults to 47821).
 */
export function sanitizeHubPort(rawPort?: string | number): number {
  const num = Number(rawPort ?? DEFAULT_HUB_PORT);
  if (!Number.isInteger(num) || num < 1024 || num > 65535) {
    return DEFAULT_HUB_PORT;
  }
  return num;
}

/**
 * Enforce strict endpoint allowlist: ONLY atelier.irakozehornet.com (HTTPS) or 127.0.0.1 loopback (HTTP).
 */
export function assertTrustedAtelierUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid Atelier URL: ${rawUrl}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error("Embedded credentials in Atelier URL rejected");
  }
  const isCloud =
    parsed.protocol === "https:" &&
    parsed.hostname === "atelier.irakozehornet.com" &&
    (parsed.port === "" || parsed.port === "443");

  let isLoopback = false;
  if (parsed.protocol === "http:" && parsed.hostname === "127.0.0.1" && parsed.port !== "") {
    const portNum = Number(parsed.port);
    isLoopback = Number.isInteger(portNum) && portNum >= 1024 && portNum <= 65535;
  }

  if (!isCloud && !isLoopback) {
    throw new Error(`Untrusted Atelier API origin rejected: ${parsed.origin}`);
  }
  return parsed.toString();
}

export function isLocalHubWorkspace(provider: WorkspaceProviderId): boolean {
  return HUB_PROVIDER_SET.has(provider);
}

export function buildStudioModuleUrl(
  provider: WorkspaceProviderId,
  tab: "home" | "memos" | "tasks" | "content" | "books" | "gallery" | "bookmarks" | "profile"
): string {
  return `${STUDIO_WEB_ORIGIN}/app/${encodeURIComponent(provider)}?tab=${encodeURIComponent(tab)}`;
}

export interface AtelierClientOptions {
  preferences: ExtensionPreferences;
  getAccessToken?: () => Promise<string>;
  fetchImpl?: typeof fetch;
}

export class AtelierRaycastClient {
  private readonly prefs: ExtensionPreferences;
  private readonly getAccessToken?: () => Promise<string>;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: AtelierClientOptions) {
    this.prefs = opts.preferences;
    this.getAccessToken = opts.getAccessToken;
    this.fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  }

  get primaryWorkspace(): WorkspaceProviderId {
    return this.prefs.primaryWorkspace || "notion";
  }

  get isDemoMode(): boolean {
    return Boolean(this.prefs.demoMode);
  }

  get hubBaseUrl(): string {
    const port = sanitizeHubPort(this.prefs.hubPort);
    return assertTrustedAtelierUrl(`http://127.0.0.1:${port}/v1`);
  }

  private shouldUseLocalHub(targetProvider: WorkspaceProviderId): boolean {
    if (this.prefs.transportMode === "hub") return true;
    if (this.prefs.transportMode === "cloud") return false;
    return isLocalHubWorkspace(targetProvider);
  }

  private async requestJson<T>(
    path: string,
    opts: {
      method?: "GET" | "POST";
      provider?: WorkspaceProviderId;
      body?: Record<string, unknown>;
    } = {}
  ): Promise<T> {
    const provider = opts.provider ?? this.primaryWorkspace;
    const useHub = this.shouldUseLocalHub(provider);
    const base = useHub ? this.hubBaseUrl : assertTrustedAtelierUrl(CLOUD_API_BASE);
    const fullUrl = assertTrustedAtelierUrl(`${base}${path}`);

    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Atelier-Workspace": provider,
    };
    if (opts.body) {
      headers["Content-Type"] = "application/json";
    }

    if (useHub) {
      if (this.prefs.hubToken) {
        headers["X-Atelier-Hub-Token"] = this.prefs.hubToken;
      }
    } else {
      if (!this.getAccessToken) {
        throw new Error("Atelier OAuth sign-in required for cloud workspaces");
      }
      const token = await this.getAccessToken();
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await this.fetchImpl(fullUrl, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Atelier API error (${response.status}): ${detail || response.statusText}`);
    }
    return (await response.json()) as T;
  }

  async checkHubHealth(): Promise<HubHealthResponse> {
    const port = sanitizeHubPort(this.prefs.hubPort);
    const url = assertTrustedAtelierUrl(`http://127.0.0.1:${port}/v1/health`);
    const headers: Record<string, string> = { Accept: "application/json" };
    if (this.prefs.hubToken) {
      headers["X-Atelier-Hub-Token"] = this.prefs.hubToken;
    }
    try {
      const resp = await this.fetchImpl(url, { method: "GET", headers });
      if (!resp.ok) {
        return { reachable: false, port, services: [] };
      }
      const data = (await resp.json().catch(() => ({}))) as {
        version?: string;
        services?: Array<{ name: string; status: string }>;
      };
      return {
        reachable: true,
        port,
        version: data.version ?? "1.0.0",
        services: Array.isArray(data.services) ? data.services : [],
      };
    } catch {
      return { reachable: false, port, services: [] };
    }
  }

  async capture(payload: RoutedCapturePayload): Promise<RoutedCaptureResponse> {
    if (this.isDemoMode) {
      return {
        ok: true,
        provider: payload.targetProvider,
        created: true,
        canonicalId: `demo-${payload.kind}-${Date.now()}`,
        message: `Saved ${payload.kind} to ${payload.targetProvider} (Demo Mode)`,
      };
    }
    return this.requestJson<RoutedCaptureResponse>("/capture", {
      method: "POST",
      provider: payload.targetProvider,
      body: payload as unknown as Record<string, unknown>,
    });
  }

  async searchWorkspace(query: string): Promise<WorkspaceSearchHit[]> {
    if (this.isDemoMode) {
      return getDemoSearchHits(this.primaryWorkspace, query);
    }
    const qs = new URLSearchParams({
      q: query,
      provider: this.primaryWorkspace,
    });
    const res = await this.requestJson<{ hits?: WorkspaceSearchHit[] }>(`/search?${qs.toString()}`);
    return Array.isArray(res.hits) ? res.hits : [];
  }

  async getTodaysCockpit(): Promise<TodaysCockpitResponse> {
    if (this.isDemoMode) {
      return getDemoCockpit(this.primaryWorkspace);
    }
    return this.requestJson<TodaysCockpitResponse>(
      `/cockpit/today?provider=${encodeURIComponent(this.primaryWorkspace)}`
    );
  }

  async startFocusSprint(params: {
    durationMin: number;
    label: string;
    apertureEnabled: boolean;
    aperturePreset: AperturePresetId;
  }): Promise<FocusSprintResponse> {
    if (this.isDemoMode) {
      return {
        ok: true,
        active: true,
        durationMin: params.durationMin,
        label: params.label,
        apertureEnabled: params.apertureEnabled,
        aperturePreset: params.aperturePreset,
        startedAtIso: new Date().toISOString(),
      };
    }
    return this.requestJson<FocusSprintResponse>("/focus/start", {
      method: "POST",
      body: params,
    });
  }

  async listContentPipeline(): Promise<ContentPipelineEntry[]> {
    if (this.isDemoMode) {
      return getDemoContentPipeline(this.primaryWorkspace);
    }
    const res = await this.requestJson<{ items?: ContentPipelineEntry[] }>(
      `/content/pipeline?provider=${encodeURIComponent(this.primaryWorkspace)}`
    );
    return Array.isArray(res.items) ? res.items : [];
  }

  async listReadingRoom(): Promise<ReadingRoomBook[]> {
    if (this.isDemoMode) {
      return getDemoReadingRoom(this.primaryWorkspace);
    }
    const res = await this.requestJson<{ books?: ReadingRoomBook[] }>(
      `/library/books?provider=${encodeURIComponent(this.primaryWorkspace)}`
    );
    return Array.isArray(res.books) ? res.books : [];
  }

  async getProfileStats(): Promise<ProfileStatsResponse> {
    const hub = await this.checkHubHealth();
    if (this.isDemoMode) {
      const stats = getDemoProfileStats(this.primaryWorkspace);
      stats.hubStatus = { reachable: hub.reachable, services: hub.services };
      return stats;
    }
    const stats = await this.requestJson<ProfileStatsResponse>(
      `/profile/stats?provider=${encodeURIComponent(this.primaryWorkspace)}`
    );
    stats.hubStatus = { reachable: hub.reachable, services: hub.services };
    return stats;
  }
}
