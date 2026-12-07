import {
  Action,
  ActionPanel,
  Icon,
  List,
  LocalStorage,
  Toast,
  openExtensionPreferences,
  showToast,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { authorizeAtelierAccount } from "./lib/auth.ts";
import { WORKSPACE_OPTIONS, buildStudioModuleUrl } from "./lib/client.ts";
import {
  STORAGE_DEMO_MODE_KEY,
  STORAGE_PRIMARY_WORKSPACE_KEY,
  createRuntimeClient,
  getPkceClient,
  resolveActivePreferences,
} from "./lib/runtime.ts";
import type { HubHealthResponse, WorkspaceProviderId } from "./lib/types.ts";

export default function ConfigureWorkspaceCommand() {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceProviderId>("notion");
  const [demoMode, setDemoMode] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [hub, setHub] = useState<HubHealthResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function refresh() {
    setIsLoading(true);
    try {
      const prefs = await resolveActivePreferences();
      setActiveWorkspace(prefs.primaryWorkspace);
      setDemoMode(Boolean(prefs.demoMode));
      const tokens = await getPkceClient().getTokens();
      setSignedIn(Boolean(tokens?.accessToken));
      const client = await createRuntimeClient();
      const health = await client.checkHubHealth();
      setHub(health);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function selectWorkspace(id: WorkspaceProviderId) {
    await LocalStorage.setItem(STORAGE_PRIMARY_WORKSPACE_KEY, id);
    setActiveWorkspace(id);
    await showToast({ style: Toast.Style.Success, title: `Primary Workspace: ${id}` });
  }

  async function toggleDemo() {
    const next = !demoMode;
    await LocalStorage.setItem(STORAGE_DEMO_MODE_KEY, String(next));
    setDemoMode(next);
    await showToast({
      style: Toast.Style.Success,
      title: next ? "Reviewer Demo Mode enabled" : "Reviewer Demo Mode disabled",
    });
  }

  async function handleSignIn() {
    try {
      await authorizeAtelierAccount(getPkceClient());
      await refresh();
      await showToast({ style: Toast.Style.Success, title: "Signed in to Atelier" });
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Sign-in failed",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  async function handleSignOut() {
    await getPkceClient().removeTokens();
    setSignedIn(false);
    await showToast({ style: Toast.Style.Success, title: "Signed out" });
  }

  return (
    <List isLoading={isLoading} navigationTitle="Configure Primary Workspace">
      <List.Section title="Connection & Account">
        <List.Item
          icon={signedIn ? Icon.CheckCircle : Icon.Person}
          title={signedIn ? "Atelier Account Connected" : "Sign in with Atelier (OAuth PKCE)"}
          subtitle="shop.irakozehornet.com"
          accessories={[{ tag: signedIn ? "Active" : "Signed Out" }]}
          actions={
            <ActionPanel>
              {signedIn ? (
                <Action title="Sign Out" onAction={handleSignOut} />
              ) : (
                <Action title="Sign in via OAuth PKCE" onAction={handleSignIn} />
              )}
              <Action title="Open Extension Preferences" onAction={openExtensionPreferences} />
            </ActionPanel>
          }
        />
        <List.Item
          icon={Icon.AppWindow}
          title="Reviewer Demo Mode"
          subtitle="Offline deterministic sample workspace"
          accessories={[{ tag: demoMode ? "Enabled" : "Off" }]}
          actions={
            <ActionPanel>
              <Action
                title={demoMode ? "Disable Demo Mode" : "Enable Demo Mode"}
                onAction={toggleDemo}
              />
            </ActionPanel>
          }
        />
        <List.Item
          icon={hub?.reachable ? Icon.CheckCircle : Icon.Circle}
          title="Local Atelier Hub"
          subtitle={`127.0.0.1:${hub?.port ?? 47821}`}
          accessories={[{ tag: hub?.reachable ? "Connected" : "Offline" }]}
          actions={
            <ActionPanel>
              <Action title="Recheck Local Hub" onAction={refresh} />
              <Action.OpenInBrowser
                title="Open Atelier Web Studio"
                url={buildStudioModuleUrl(activeWorkspace, "home")}
              />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Primary Workspace">
        {WORKSPACE_OPTIONS.map((ws) => (
          <List.Item
            key={ws.id}
            icon={activeWorkspace === ws.id ? Icon.CheckCircle : Icon.Circle}
            title={ws.label}
            accessories={[
              { tag: ws.transport === "hub" ? "Local Hub" : "Cloud Proxy" },
              ...(activeWorkspace === ws.id ? [{ tag: "Primary" }] : []),
            ]}
            actions={
              <ActionPanel>
                <Action title={`Use ${ws.label}`} onAction={() => selectWorkspace(ws.id)} />
                <Action.OpenInBrowser
                  title="Open in Web Studio"
                  url={buildStudioModuleUrl(ws.id, "home")}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
