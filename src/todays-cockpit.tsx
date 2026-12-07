import { Action, ActionPanel, Icon, List, Toast, showToast } from "@raycast/api";
import { useEffect, useState } from "react";
import { workspaceDisplayName } from "./lib/format.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { TodaysCockpitResponse } from "./lib/types.ts";

export default function TodaysCockpitCommand() {
  const [cockpit, setCockpit] = useState<TodaysCockpitResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = await createRuntimeClient();
        const data = await client.getTodaysCockpit();
        if (!cancelled) setCockpit(data);
      } catch (error) {
        if (!cancelled) {
          await showToast({
            style: Toast.Style.Failure,
            title: "Unable to load Today's Cockpit",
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
    <List
      isLoading={isLoading}
      navigationTitle={
        cockpit ? `Today's Cockpit — ${workspaceDisplayName(cockpit.primaryProvider)}` : "Today's Cockpit"
      }
    >
      {cockpit ? (
        <>
          <List.Section title="Daily Intention" subtitle={cockpit.dateIso}>
            <List.Item
              icon={Icon.Star}
              title={cockpit.dailyIntention}
              actions={
                <ActionPanel>
                  <Action.OpenInBrowser title="Open Studio Home" url={cockpit.studioUrl} />
                  <Action.CopyToClipboard title="Copy Intention" content={cockpit.dailyIntention} />
                </ActionPanel>
              }
            />
          </List.Section>

          <List.Section title="Next Moves">
            {cockpit.nextMoves.map((task) => (
              <List.Item
                key={task.id}
                icon={task.done ? Icon.CheckCircle : Icon.Circle}
                title={task.text}
                subtitle={task.listName}
                accessories={[
                  ...(task.timeLabel ? [{ text: task.timeLabel }] : []),
                  { tag: task.priority },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open in Tasks" url={cockpit.studioUrl} />
                    <Action.CopyToClipboard title="Copy Task" content={task.text} />
                  </ActionPanel>
                }
              />
            ))}
          </List.Section>

          <List.Section title="Ideal Week Frames">
            {cockpit.idealWeekFrames.map((frame) => (
              <List.Item
                key={frame.id}
                icon={Icon.Clock}
                title={frame.name}
                subtitle={frame.lists.join(", ")}
                accessories={[{ text: frame.timeRange }]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open Planner" url={cockpit.studioUrl} />
                  </ActionPanel>
                }
              />
            ))}
          </List.Section>
        </>
      ) : null}
    </List>
  );
}
