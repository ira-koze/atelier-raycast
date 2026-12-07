import { Action, ActionPanel, Icon, List, Toast, showToast } from "@raycast/api";
import { useEffect, useState } from "react";
import { buildStudioModuleUrl } from "./lib/client.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { WorkspaceSearchHit } from "./lib/types.ts";

function iconForKind(kind: WorkspaceSearchHit["kind"]): Icon {
  switch (kind) {
    case "task":
      return Icon.CheckCircle;
    case "memo":
      return Icon.Document;
    case "book":
      return Icon.Book;
    case "bookmark":
      return Icon.Bookmark;
    case "content_item":
      return Icon.Pencil;
    case "gallery_item":
      return Icon.Image;
    default:
      return Icon.MagnifyingGlass;
  }
}

export default function SearchWorkspaceCommand() {
  const [searchText, setSearchText] = useState("");
  const [hits, setHits] = useState<WorkspaceSearchHit[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setIsLoading(true);
      try {
        const client = await createRuntimeClient();
        const res = await client.searchWorkspace(searchText);
        if (!cancelled) setHits(res);
      } catch (error) {
        if (!cancelled) {
          await showToast({
            style: Toast.Style.Failure,
            title: "Search failed",
            message: error instanceof Error ? error.message : String(error),
          });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [searchText]);

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search tasks, memos, books, bookmarks, content..."
      throttle
    >
      {hits.map((hit) => {
        const targetUrl = hit.url || buildStudioModuleUrl(hit.provider, "home");
        return (
          <List.Item
            key={hit.canonicalId}
            icon={iconForKind(hit.kind)}
            title={hit.title}
            subtitle={hit.subtitle}
            accessories={[{ tag: hit.kind.replace("_", " ") }]}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open in Atelier" url={targetUrl} />
                <Action.CopyToClipboard title="Copy Title" content={hit.title} />
                {hit.url ? <Action.CopyToClipboard title="Copy URL" content={hit.url} /> : null}
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
