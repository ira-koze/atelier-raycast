import { Action, ActionPanel, Icon, List, Toast, showToast } from "@raycast/api";
import { useEffect, useState } from "react";
import { buildStudioModuleUrl } from "./lib/client.ts";
import { workspaceDisplayName } from "./lib/format.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { ProfileStatsResponse } from "./lib/types.ts";

export default function OpenProfileStatsCommand() {
  const [stats, setStats] = useState<ProfileStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = await createRuntimeClient();
        const data = await client.getProfileStats();
        if (!cancelled) setStats(data);
      } catch (error) {
        if (!cancelled) {
          await showToast({
            style: Toast.Style.Failure,
            title: "Unable to load Profile Stats",
            message: error instanceof Error ? error.message : String(error),
          });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <List isLoading={isLoading} navigationTitle="Atelier Profile Stats">
      {stats ? (
        <>
          <List.Section
            title={stats.displayName}
            subtitle={workspaceDisplayName(stats.primaryProvider)}
          >
            <List.Item
              icon={Icon.Flame}
              title="Studio Streak"
              accessories={[{ text: `${stats.studioStreak} days (${stats.activeDays14}/14 active)` }]}
              actions={
                <ActionPanel>
                  <Action.OpenInBrowser title="Open Profile" url={stats.studioUrl} />
                </ActionPanel>
              }
            />
            <List.Item
              icon={Icon.CheckCircle}
              title="Tasks Completed (7d)"
              accessories={[{ text: String(stats.tasksCompletedWeek) }]}
            />
            <List.Item
              icon={Icon.Book}
              title="Reading Time (7d)"
              accessories={[{ text: `${stats.readingMinutesWeek} min` }]}
            />
            <List.Item
              icon={Icon.Document}
              title="Memos & Bookmarks (7d)"
              accessories={[{ text: `${stats.memosWeek} memos · ${stats.bookmarksWeek} bookmarks` }]}
            />
          </List.Section>

          <List.Section title="Gallery Boards">
            {stats.galleryBoards.map((board) => (
              <List.Item
                key={board.name}
                icon={Icon.Image}
                title={board.name}
                accessories={[{ tag: board.group }, { text: `${board.count} items` }]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser
                      title="Open Gallery"
                      url={buildStudioModuleUrl(stats.primaryProvider, "gallery")}
                    />
                  </ActionPanel>
                }
              />
            ))}
          </List.Section>

          {stats.hubStatus.reachable ? (
            <List.Section title="Local Atelier Hub">
              {stats.hubStatus.services.length > 0 ? (
                stats.hubStatus.services.map((svc) => (
                  <List.Item
                    key={svc.name}
                    icon={Icon.Network}
                    title={svc.name}
                    accessories={[{ tag: svc.status }]}
                  />
                ))
              ) : (
                <List.Item
                  icon={Icon.CheckCircle}
                  title="Atelier Hub Connected"
                  subtitle="127.0.0.1:47821"
                />
              )}
            </List.Section>
          ) : null}
        </>
      ) : null}
    </List>
  );
}
