import { Action, ActionPanel, Form, LaunchProps, Toast, popToRoot, showToast } from "@raycast/api";
import { useState } from "react";
import { WORKSPACE_OPTIONS } from "./lib/client.ts";
import { parseCommaTags, workspaceDisplayName } from "./lib/format.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { WorkspaceProviderId } from "./lib/types.ts";

interface MemoFormValues {
  body: string;
  tags: string;
  targetProvider: string;
}

export default function QuickMemoCommand(
  props: LaunchProps<{ arguments: { body?: string } }>
) {
  const [body, setBody] = useState(props.arguments?.body ?? "");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(values: MemoFormValues) {
    const content = values.body.trim();
    if (!content) {
      await showToast({ style: Toast.Style.Failure, title: "Memo content is required" });
      return;
    }

    setIsLoading(true);
    try {
      const client = await createRuntimeClient();
      const target = (values.targetProvider || client.primaryWorkspace) as WorkspaceProviderId;
      const result = await client.capture({
        kind: "memo",
        targetProvider: target,
        text: content,
        tags: parseCommaTags(values.tags),
      });
      await showToast({
        style: Toast.Style.Success,
        title: "Memo saved",
        message: result.message || workspaceDisplayName(target),
      });
      await popToRoot();
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to save memo",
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
          <Action.SubmitForm title="Save Memo" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="body"
        title="Memo"
        placeholder="Capture a quick note..."
        value={body}
        onChange={setBody}
      />
      <Form.TextField id="tags" title="Tags" placeholder="notes, ideas" />
      <Form.Dropdown id="targetProvider" title="Workspace" defaultValue="">
        <Form.Dropdown.Item value="" title="Primary Workspace (Default)" />
        {WORKSPACE_OPTIONS.map((w) => (
          <Form.Dropdown.Item key={w.id} value={w.id} title={w.label} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}
