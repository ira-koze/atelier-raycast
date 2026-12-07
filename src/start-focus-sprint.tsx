import { Action, ActionPanel, Form, Toast, popToRoot, showToast } from "@raycast/api";
import { useState } from "react";
import { createRuntimeClient } from "./lib/runtime.ts";
import type { AperturePresetId } from "./lib/types.ts";

interface FocusSprintFormValues {
  durationMin: string;
  label: string;
  apertureEnabled: boolean;
  aperturePreset: AperturePresetId;
}

export default function StartFocusSprintCommand() {
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(values: FocusSprintFormValues) {
    setIsLoading(true);
    try {
      const client = await createRuntimeClient();
      const durationMin = Math.max(5, Math.min(180, Number(values.durationMin) || 25));
      const res = await client.startFocusSprint({
        durationMin,
        label: values.label.trim() || "Deep Work Sprint",
        apertureEnabled: Boolean(values.apertureEnabled),
        aperturePreset: values.aperturePreset || "frosted",
      });
      await showToast({
        style: Toast.Style.Success,
        title: `Focus Sprint started (${res.durationMin}m)`,
        message: res.apertureEnabled ? `Aperture: ${res.aperturePreset}` : res.label,
      });
      await popToRoot();
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to start sprint",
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
          <Action.SubmitForm title="Start Focus Sprint" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="durationMin" title="Duration" defaultValue="25">
        <Form.Dropdown.Item value="15" title="15 minutes" />
        <Form.Dropdown.Item value="25" title="25 minutes (Pomodoro)" />
        <Form.Dropdown.Item value="45" title="45 minutes (Deep Block)" />
        <Form.Dropdown.Item value="60" title="60 minutes" />
      </Form.Dropdown>
      <Form.TextField id="label" title="Session Label" defaultValue="Deep Craft Sprint" />
      <Form.Checkbox
        id="apertureEnabled"
        title="Aperture Focus"
        label="Enable 3-tier optical depth-of-field"
        defaultValue={true}
      />
      <Form.Dropdown id="aperturePreset" title="Aperture Preset" defaultValue="frosted">
        <Form.Dropdown.Item value="frosted" title="Frosted (f/2.8)" />
        <Form.Dropdown.Item value="cinema" title="Cinema (f/1.4)" />
        <Form.Dropdown.Item value="copper" title="Copper (f/2.0)" />
        <Form.Dropdown.Item value="ink" title="Ink (f/0)" />
        <Form.Dropdown.Item value="mist" title="Mist (f/5.6)" />
      </Form.Dropdown>
    </Form>
  );
}
