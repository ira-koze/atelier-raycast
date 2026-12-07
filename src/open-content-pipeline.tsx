import { Action, ActionPanel, Icon, List, Toast, showToast } from "@raycast/api";
import { useEffect, useState } from "react";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { ContentPipelineEntry } from "./lib/types.ts";

const STAGES: Array<ContentPipelineEntry["stage"]> = ["Idea", "Script", "Production", "Published"];

export default function OpenContentPipelineCommand() {
  const [items, setItems] = useState<ContentPipelineEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = await createRuntimeClient();
        const data = await client.listContentPipeline();
        if (!cancelled) setItems(data);
      } catch (error) {
        if (!cancelled) {
          await showToast({
            style: Toast.Style.Failure,
            title: "Unable to load Content Pipeline",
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
    <List isLoading={isLoading} searchBarPlaceholder="Filter content pipeline...">
      {STAGES.map((stage) => {
        const group = items.filter((item) => item.stage === stage);
        if (!group.length) return null;
        return (
          <List.Section key={stage} title={stage} subtitle={`${group.length}`}>
            {group.map((entry) => (
              <List.Item
                key={entry.id}
                icon={Icon.Pencil}
                title={entry.title}
                subtitle={entry.channel}
                accessories={[{ text: `${entry.words} words` }]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open in Atelier Content" url={entry.studioUrl} />
                    <Action.CopyToClipboard title="Copy Title" content={entry.title} />
                  </ActionPanel>
                }
              />
            ))}
          </List.Section>
        );
      })}
    </List>
  );
}
