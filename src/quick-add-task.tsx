import { Action, ActionPanel, Form, LaunchProps, Toast, popToRoot, showToast } from "@raycast/api";
import { useState } from "react";
import { WORKSPACE_OPTIONS } from "./lib/client.ts";
import { parseCommaTags, workspaceDisplayName } from "./lib/format.ts";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { WorkspaceProviderId } from "./lib/types.ts";

interface TaskFormValues {
  text: string;
  listName: string;
  priority: string;
  tags: string;
  targetProvider: string;
}

export default function QuickAddTaskCommand(
  props: LaunchProps<{ arguments: { text?: string } }>
) {
  const [text, setText] = useState(props.arguments?.text ?? "");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(values: TaskFormValues) {
    const raw = values.text.trim();
    if (!raw) {
      await showToast({ style: Toast.Style.Failure, title: "Task text is required" });
      return;
    }

    setIsLoading(true);
    try {
      const client = await createRuntimeClient();
      const target = (values.targetProvider || client.primaryWorkspace) as WorkspaceProviderId;
      const result = await client.capture({
        kind: "task",
        targetProvider: target,
        text: raw,
        listName: values.listName.trim() || "Inbox",
        priority: values.priority || "medium",
        tags: parseCommaTags(values.tags),
      });
      await showToast({
        style: Toast.Style.Success,
        title: "Task captured",
        message: result.message || workspaceDisplayName(target),
      });
      await popToRoot();
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to add task",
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
          <Action.SubmitForm title="Add Task" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="text"
        title="Task (NLP)"
        placeholder="Draft essay tomorrow 9am !high #Writing"
        value={text}
        onChange={setText}
      />
      <Form.TextField id="listName" title="List" defaultValue="Inbox" />
      <Form.Dropdown id="priority" title="Priority" defaultValue="medium">
        <Form.Dropdown.Item value="low" title="Low" />
        <Form.Dropdown.Item value="medium" title="Medium" />
        <Form.Dropdown.Item value="high" title="High" />
        <Form.Dropdown.Item value="urgent" title="Urgent" />
      </Form.Dropdown>
      <Form.TextField id="tags" title="Tags" placeholder="writing, craft" />
      <Form.Dropdown id="targetProvider" title="Workspace" defaultValue="">
        <Form.Dropdown.Item value="" title="Primary Workspace (Default)" />
        {WORKSPACE_OPTIONS.map((w) => (
          <Form.Dropdown.Item key={w.id} value={w.id} title={w.label} />
        ))}
      </Form.Dropdown>
    </Form>
  );
}
