/**
 * Deterministic, zero-personal-data Reviewer Demo fixtures for Raycast Store verification.
 */

import type {
  ContentPipelineEntry,
  ProfileStatsResponse,
  ReadingRoomBook,
  TodaysCockpitResponse,
  WorkspaceProviderId,
  WorkspaceSearchHit,
} from "./types.ts";

export function getDemoCockpit(primaryProvider: WorkspaceProviderId): TodaysCockpitResponse {
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    dateIso: todayIso,
    primaryProvider,
    dailyIntention: "Write with clarity and ship focused creative work",
    nextMoves: [
      {
        id: "demo-task-1",
        text: "Draft essay on calm digital tools",
        listName: "Writing",
        priority: "high",
        timeLabel: "09:30",
        done: false,
      },
      {
        id: "demo-task-2",
        text: "Review editorial grid spacing across studio modules",
        listName: "Studio",
        priority: "medium",
        timeLabel: "11:00",
        done: false,
      },
      {
        id: "demo-task-3",
        text: "Curate weekend reading bookmarks",
        listName: "Inbox",
        priority: "low",
        timeLabel: "15:00",
        done: false,
      },
    ],
    idealWeekFrames: [
      { id: "frame-1", name: "Deep Writing", timeRange: "09:00–11:30", lists: ["Writing"] },
      { id: "frame-2", name: "Studio Craft", timeRange: "13:30–16:00", lists: ["Studio"] },
      { id: "frame-3", name: "Reading & Review", timeRange: "18:00–19:00", lists: ["Inbox"] },
    ],
    studioUrl: `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=home`,
  };
}

export function getDemoSearchHits(
  primaryProvider: WorkspaceProviderId,
  query: string
): WorkspaceSearchHit[] {
  const now = Date.now();
  const all: WorkspaceSearchHit[] = [
    {
      canonicalId: "0193a100-0010-7000-8000-000000000001",
      kind: "task",
      provider: primaryProvider,
      title: "Draft essay on calm digital tools",
      subtitle: "Writing · High · 09:30",
      tags: ["writing", "craft"],
      updatedAtMs: now,
    },
    {
      canonicalId: "0193a100-0010-7000-8000-000000000002",
      kind: "memo",
      provider: primaryProvider,
      title: "Quiet interfaces earn attention by subtraction",
      subtitle: "Memo · Today",
      tags: ["design", "notes"],
      updatedAtMs: now - 3600_000,
    },
    {
      canonicalId: "0193a100-0010-7000-8000-000000000003",
      kind: "book",
      provider: primaryProvider,
      title: "Meditations — Marcus Aurelius",
      subtitle: "Philosophy · 64% read",
      url: `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=books&book=meditations`,
      tags: ["philosophy"],
      updatedAtMs: now - 7200_000,
    },
    {
      canonicalId: "0193a100-0010-7000-8000-000000000004",
      kind: "bookmark",
      provider: primaryProvider,
      title: "Local-First Software: You Own Your Data",
      subtitle: "inkandswitch.com · Systems",
      url: "https://www.inkandswitch.com/local-first/",
      tags: ["local-first", "architecture"],
      updatedAtMs: now - 10800_000,
    },
    {
      canonicalId: "0193a100-0010-7000-8000-000000000005",
      kind: "content_item",
      provider: primaryProvider,
      title: "Optical Depth-of-Field for Long-Form Reading",
      subtitle: "Production · Design · 980 words",
      url: `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=content`,
      tags: ["aperture"],
      updatedAtMs: now - 14400_000,
    },
    {
      canonicalId: "0193a100-0010-7000-8000-000000000006",
      kind: "gallery_item",
      provider: primaryProvider,
      title: "Copper Light Study I",
      subtitle: "Gallery · Lighting · Stills",
      url: `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=gallery`,
      tags: ["lighting"],
      updatedAtMs: now - 18000_000,
    },
  ];
  const needle = query.trim().toLowerCase();
  if (!needle) return all;
  return all.filter(
    (hit) =>
      hit.title.toLowerCase().includes(needle) ||
      hit.subtitle.toLowerCase().includes(needle) ||
      (hit.tags ?? []).some((t) => t.toLowerCase().includes(needle))
  );
}

export function getDemoContentPipeline(primaryProvider: WorkspaceProviderId): ContentPipelineEntry[] {
  const base = `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=content`;
  return [
    {
      id: "content-1",
      title: "Designing Calm Digital Workspaces",
      stage: "Script",
      channel: "Editorial",
      words: 1420,
      studioUrl: `${base}&item=content-1`,
    },
    {
      id: "content-2",
      title: "Optical Depth-of-Field for Long-Form Reading",
      stage: "Production",
      channel: "Design",
      words: 980,
      studioUrl: `${base}&item=content-2`,
    },
    {
      id: "content-3",
      title: "Local-First Knowledge Graphs Explained",
      stage: "Idea",
      channel: "Engineering",
      words: 310,
      studioUrl: `${base}&item=content-3`,
    },
    {
      id: "content-4",
      title: "Minimal Typography in High-Density Tools",
      stage: "Published",
      channel: "Editorial",
      words: 2150,
      studioUrl: `${base}&item=content-4`,
    },
  ];
}

export function getDemoReadingRoom(primaryProvider: WorkspaceProviderId): ReadingRoomBook[] {
  const base = `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=books`;
  return [
    {
      id: "book-1",
      slug: "meditations",
      title: "Meditations",
      author: "Marcus Aurelius",
      category: "Philosophy",
      status: "reading",
      progress: 64,
      highlightsCount: 12,
      latestHighlight: "The impediment to action advances action.",
      readerUrl: `${base}&book=meditations`,
    },
    {
      id: "book-2",
      slug: "elements-of-editorial-grid",
      title: "Elements of Editorial Grid",
      author: "Public Domain Monograph",
      category: "Typography",
      status: "reading",
      progress: 38,
      highlightsCount: 7,
      latestHighlight: "Measure and proportion establish rhythm before a headline is read.",
      readerUrl: `${base}&book=elements-of-editorial-grid`,
    },
    {
      id: "book-3",
      slug: "craft-of-evergreen-notes",
      title: "The Craft of Evergreen Notes",
      author: "Studio Anthology",
      category: "Systems",
      status: "finished",
      progress: 100,
      highlightsCount: 19,
      readerUrl: `${base}&book=craft-of-evergreen-notes`,
    },
  ];
}

export function getDemoProfileStats(primaryProvider: WorkspaceProviderId): ProfileStatsResponse {
  return {
    displayName: "Store Reviewer",
    primaryProvider,
    studioStreak: 12,
    activeDays14: 11,
    tasksCompletedWeek: 18,
    readingMinutesWeek: 145,
    memosWeek: 9,
    bookmarksWeek: 7,
    galleryBoards: [
      { name: "Lighting", count: 8, group: "stills" },
      { name: "Typography", count: 14, group: "stills" },
      { name: "Motion Studies", count: 5, group: "motion" },
    ],
    hubStatus: {
      reachable: false,
      services: [],
    },
    studioUrl: `https://atelier.irakozehornet.com/app/${primaryProvider}?tab=profile`,
  };
}
