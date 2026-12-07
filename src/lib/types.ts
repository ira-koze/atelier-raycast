/**
 * Public API DTO types for the thin MIT Atelier Raycast client.
 * Contains strictly wire request/response interfaces — zero proprietary logic.
 */

export type WorkspaceProviderId =
  | "notion"
  | "obsidian"
  | "evernote"
  | "logseq"
  | "joplin"
  | "siyuan"
  | "apple-notes"
  | "bear"
  | "capacities"
  | "craft"
  | "todoist"
  | "google-calendar";

export type TransportMode = "auto" | "cloud" | "hub";

export type AperturePresetId = "frosted" | "cinema" | "copper" | "ink" | "mist";

export type CaptureKind = "task" | "memo" | "bookmark" | "highlight";

export interface ExtensionPreferences {
  transportMode: TransportMode;
  primaryWorkspace: WorkspaceProviderId;
  hubPort?: string;
  hubToken?: string;
  demoMode?: boolean;
}

export interface RoutedCapturePayload {
  kind: CaptureKind;
  targetProvider: WorkspaceProviderId;
  text?: string;
  title?: string;
  url?: string;
  tags?: string[];
  listName?: string;
  priority?: string;
  note?: string;
  metadata?: Record<string, unknown>;
}

export interface RoutedCaptureResponse {
  ok: boolean;
  provider: WorkspaceProviderId;
  created: boolean;
  externalRef?: string;
  canonicalId?: string;
  message?: string;
}

export interface WorkspaceSearchHit {
  canonicalId: string;
  kind: "task" | "memo" | "bookmark" | "book" | "content_item" | "gallery_item";
  provider: WorkspaceProviderId;
  title: string;
  subtitle: string;
  url?: string;
  tags?: string[];
  updatedAtMs: number;
}

export interface IdealWeekFrameSummary {
  id: string;
  name: string;
  timeRange: string;
  lists: string[];
}

export interface CockpitTaskSummary {
  id: string;
  text: string;
  listName: string;
  priority: string;
  timeLabel?: string;
  done: boolean;
}

export interface TodaysCockpitResponse {
  dateIso: string;
  primaryProvider: WorkspaceProviderId;
  dailyIntention: string;
  nextMoves: CockpitTaskSummary[];
  idealWeekFrames: IdealWeekFrameSummary[];
  studioUrl: string;
}

export interface FocusSprintResponse {
  ok: boolean;
  active: boolean;
  durationMin: number;
  label: string;
  apertureEnabled: boolean;
  aperturePreset: AperturePresetId;
  startedAtIso: string;
}

export interface ContentPipelineEntry {
  id: string;
  title: string;
  stage: "Idea" | "Script" | "Production" | "Published";
  channel: string;
  words: number;
  studioUrl: string;
}

export interface ReadingRoomBook {
  id: string;
  slug: string;
  title: string;
  author: string;
  category: string;
  status: "reading" | "unread" | "finished";
  progress: number;
  highlightsCount: number;
  latestHighlight?: string;
  readerUrl: string;
}

export interface GalleryBoardSummary {
  name: string;
  count: number;
  group: "stills" | "motion";
}

export interface ProfileStatsResponse {
  displayName: string;
  primaryProvider: WorkspaceProviderId;
  studioStreak: number;
  activeDays14: number;
  tasksCompletedWeek: number;
  readingMinutesWeek: number;
  memosWeek: number;
  bookmarksWeek: number;
  galleryBoards: GalleryBoardSummary[];
  hubStatus: {
    reachable: boolean;
    services: Array<{ name: string; status: string }>;
  };
  studioUrl: string;
}

export interface HubHealthResponse {
  reachable: boolean;
  port: number;
  version?: string;
  services: Array<{ name: string; status: string }>;
}

export interface WorkspaceOption {
  id: WorkspaceProviderId;
  label: string;
  transport: "cloud" | "hub";
}
