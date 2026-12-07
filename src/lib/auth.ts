/**
 * Thin OAuth 2.0 PKCE client for Atelier Account authentication
 * against shop.irakozehornet.com and atelier.irakozehornet.com.
 */

export const ATELIER_OAUTH_CONFIG = Object.freeze({
  authorizeEndpoint: "https://shop.irakozehornet.com/oauth/authorize",
  tokenEndpoint: "https://atelier.irakozehornet.com/v1/auth/token",
  clientId: "atelier-raycast-extension-v1",
  scope: "atelier:studio atelier:capture entitlement:atelier-os-free",
});

export interface OAuthTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  isExpired?: () => boolean;
}

export interface OAuthAuthorizationRequest {
  codeVerifier: string;
  state: string;
  redirectURI: string;
  toURL: () => string;
}

export interface PkceClientAdapter {
  getTokens: () => Promise<OAuthTokenSet | undefined>;
  setTokens: (tokens: {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  }) => Promise<void>;
  removeTokens: () => Promise<void>;
  authorizationRequest: (opts: {
    endpoint: string;
    clientId: string;
    scope: string;
    extraParameters?: Record<string, string>;
  }) => Promise<OAuthAuthorizationRequest>;
  authorize: (request: OAuthAuthorizationRequest) => Promise<{ authorizationCode: string }>;
}

/**
 * Exchange an OAuth authorization code + PKCE verifier at atelier.irakozehornet.com.
 */
export async function exchangeAuthorizationCode(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
  fetchImpl?: typeof fetch;
}): Promise<{ access_token: string; refresh_token?: string; expires_in?: number }> {
  const fetchFn = params.fetchImpl ?? globalThis.fetch;
  const response = await fetchFn(ATELIER_OAUTH_CONFIG.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      grant_type: "authorization_code",
      client_id: ATELIER_OAUTH_CONFIG.clientId,
      code: params.code,
      code_verifier: params.codeVerifier,
      redirect_uri: params.redirectUri,
    }),
  });
  if (!response.ok) {
    throw new Error(`Atelier OAuth token exchange failed (${response.status})`);
  }
  const data = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  if (!data?.access_token) {
    throw new Error("Atelier OAuth response missing access_token");
  }
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_in: data.expires_in,
  };
}

/**
 * Refresh an expired OAuth session using the stored refresh token.
 */
export async function refreshAccessToken(params: {
  refreshToken: string;
  fetchImpl?: typeof fetch;
}): Promise<{ access_token: string; refresh_token?: string; expires_in?: number }> {
  const fetchFn = params.fetchImpl ?? globalThis.fetch;
  const response = await fetchFn(ATELIER_OAUTH_CONFIG.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      grant_type: "refresh_token",
      client_id: ATELIER_OAUTH_CONFIG.clientId,
      refresh_token: params.refreshToken,
    }),
  });
  if (!response.ok) {
    throw new Error(`Atelier OAuth token refresh failed (${response.status})`);
  }
  const data = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  if (!data?.access_token) {
    throw new Error("Atelier OAuth refresh response missing access_token");
  }
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token ?? params.refreshToken,
    expires_in: data.expires_in,
  };
}

/**
 * Authorize (or reuse / refresh) a valid Atelier OAuth PKCE access token.
 */
export async function authorizeAtelierAccount(
  pkceClient: PkceClientAdapter,
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<string> {
  const existing = await pkceClient.getTokens();
  if (existing?.accessToken) {
    const expired = typeof existing.isExpired === "function" ? existing.isExpired() : false;
    if (!expired) {
      return existing.accessToken;
    }
    if (existing.refreshToken) {
      const refreshed = await refreshAccessToken({
        refreshToken: existing.refreshToken,
        fetchImpl,
      });
      await pkceClient.setTokens(refreshed);
      return refreshed.access_token;
    }
  }

  const request = await pkceClient.authorizationRequest({
    endpoint: ATELIER_OAUTH_CONFIG.authorizeEndpoint,
    clientId: ATELIER_OAUTH_CONFIG.clientId,
    scope: ATELIER_OAUTH_CONFIG.scope,
  });

  const { authorizationCode } = await pkceClient.authorize(request);
  const tokens = await exchangeAuthorizationCode({
    code: authorizationCode,
    codeVerifier: request.codeVerifier,
    redirectUri: request.redirectURI,
    fetchImpl,
  });
  await pkceClient.setTokens(tokens);
  return tokens.access_token;
}
