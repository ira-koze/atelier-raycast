import { Action, ActionPanel, Icon, List, Toast, showToast } from "@raycast/api";
import { useEffect, useState } from "react";
import { formatProgressMeter } from "./lib/format.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { ReadingRoomBook } from "./lib/types.ts";

export default function OpenReadingRoomCommand() {
  const [books, setBooks] = useState<ReadingRoomBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = await createRuntimeClient();
        const data = await client.listReadingRoom();
        if (!cancelled) setBooks(data);
      } catch (error) {
        if (!cancelled) {
          await showToast({
            style: Toast.Style.Failure,
            title: "Unable to load Reading Room",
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
    <List isLoading={isLoading} searchBarPlaceholder="Search books and highlights...">
      {books.map((book) => (
        <List.Item
          key={book.id}
          icon={Icon.Book}
          title={book.title}
          subtitle={`${book.author} · ${book.category}`}
          accessories={[
            { text: formatProgressMeter(book.progress) },
            { tag: `${book.highlightsCount} highlights` },
          ]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="Open in Reading Room" url={book.readerUrl} />
              {book.latestHighlight ? (
                <Action.CopyToClipboard title="Copy Latest Highlight" content={book.latestHighlight} />
              ) : null}
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
