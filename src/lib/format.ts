/**
 * Minimal display formatting helpers (strictly UI presentation, zero domain algorithms).
 */

import { WORKSPACE_OPTIONS } from "./client.ts";
import type { WorkspaceProviderId } from "./types.ts";

export function workspaceDisplayName(id: WorkspaceProviderId): string {
  const found = WORKSPACE_OPTIONS.find((w) => w.id === id);
  return found ? found.label : id;
}

export function parseCommaTags(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((t) => t.replace(/^#/, "").trim())
    .filter(Boolean);
}

export function isValidHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function formatProgressMeter(pct: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const filled = Math.round(clamped / 10);
  return `${"█".repeat(filled)}${"░".repeat(10 - filled)} ${clamped}%`;
}
