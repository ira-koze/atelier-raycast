import { Action, ActionPanel, Form, LaunchProps, Toast, popToRoot, showToast } from "@raycast/api";
import { useState } from "react";
import { WORKSPACE_OPTIONS } from "./lib/client.ts";
import { isValidHttpUrl, parseCommaTags, workspaceDisplayName } from "./lib/format.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { WorkspaceProviderId } from "./lib/types.ts";

interface BookmarkFormValues {
  url: string;
  title: string;
  collection: string;
  tags: string;
  note: string;
  targetProvider: string;
}

export default function SaveBookmarkCommand(
  props: LaunchProps<{ arguments: { url?: string } }>
) {
  const [url, setUrl] = useState(props.arguments?.url ?? "");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(values: BookmarkFormValues) {
    if (!isValidHttpUrl(values.url)) {
      await showToast({ style: Toast.Style.Failure, title: "Enter a valid HTTP or HTTPS URL" });
      return;
    }

    setIsLoading(true);
    try {
      const client = await createRuntimeClient();
      const target = (values.targetProvider || client.primaryWorkspace) as WorkspaceProviderId;
      const result = await client.capture({
        kind: "bookmark",
        targetProvider: target,
        url: values.url.trim(),
        title: values.title.trim() || values.url.trim(),
        tags: parseCommaTags(values.tags),
        note: values.note.trim() || undefined,
        metadata: { collection: values.collection.trim() || "Inbox" },
      });
      await showToast({
        style: Toast.Style.Success,
        title: "Bookmark saved",
        message: result.message || workspaceDisplayName(target),
      });
      await popToRoot();
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to save bookmark",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Bookmark" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="url"
        title="URL"
        placeholder="https://example.com/article"
        value={url}
        onChange={setUrl}
      />
      <Form.TextField id="title" title="Title" placeholder="Optional page title" />
      <Form.TextField id="collection" title="Collection" defaultValue="Inbox" />
      <Form.TextField id="tags" title="Tags" placeholder="craft, systems" />
      <Form.TextArea id="note" title="Note" placeholder="Optional margin note" />
      <Form.Dropdown id="targetProvider" title="Workspace" defaultValue="">
        <Form.Dropdown.Item value="" title="Primary Workspace (Default)" />
        {WORKSPACE_OPTIONS.map((w) => (
          <Form.Dropdown.Item key={w.id} value={w.id} title={w.label} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}
