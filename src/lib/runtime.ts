/**
 * Raycast runtime wiring connecting @raycast/api preferences, LocalStorage,
 * and OAuth.PKCEClient to the thin AtelierRaycastClient.
 */

import { LocalStorage, OAuth, getPreferenceValues } from "@raycast/api";
import { authorizeAtelierAccount } from "./auth.ts";
import { AtelierRaycastClient } from "./client.ts";
import type { ExtensionPreferences, WorkspaceProviderId } from "./types.ts";

export const STORAGE_PRIMARY_WORKSPACE_KEY = "atelier_primary_workspace_override";
export const STORAGE_DEMO_MODE_KEY = "atelier_demo_mode_override";

const pkceClient = new OAuth.PKCEClient({
  redirectMethod: OAuth.RedirectMethod.Web,
  providerName: "Atelier",
  providerIcon: "command-icon.png",
  description: "Sign in to your Atelier account at shop.irakozehornet.com",
});

export function getPkceClient(): OAuth.PKCEClient {
  return pkceClient;
}

export async function resolveActivePreferences(): Promise<ExtensionPreferences> {
  const prefs = getPreferenceValues<ExtensionPreferences>();
  const storedWs = await LocalStorage.getItem<string>(STORAGE_PRIMARY_WORKSPACE_KEY);
  const storedDemo = await LocalStorage.getItem<string>(STORAGE_DEMO_MODE_KEY);
  return {
    ...prefs,
    primaryWorkspace: (storedWs as WorkspaceProviderId | undefined) || prefs.primaryWorkspace || "notion",
    demoMode: storedDemo != null ? storedDemo === "true" : Boolean(prefs.demoMode),
  };
}

export async function createRuntimeClient(): Promise<AtelierRaycastClient> {
  const preferences = await resolveActivePreferences();
  return new AtelierRaycastClient({
    preferences,
    getAccessToken: () => authorizeAtelierAccount(pkceClient),
  });
}
