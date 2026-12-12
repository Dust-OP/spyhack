import "server-only";
import * as oidc from "openid-client";
import { authSettings } from "./config";

let cached: Promise<oidc.Configuration> | undefined;

/** Reads the sign-in service's addresses once, and tries again after a failure. */
export function provider() {
  const settings = authSettings();
  if (!settings) throw new Error("Sign-in is not set up.");
  // Plain http is only for a test sign-in service on this computer.
  const local = settings.issuer.hostname === "localhost" && process.env.NODE_ENV !== "production";
  cached ??= oidc
    .discovery(settings.issuer, settings.clientId, settings.clientSecret, undefined, local ? { execute: [oidc.allowInsecureRequests] } : undefined)
    .catch((error) => {
      cached = undefined;
      throw error;
    });
  return cached;
}
