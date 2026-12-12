import "server-only";
import * as oidc from "openid-client";
import { testUrl } from "./config";

let cached: Promise<oidc.Configuration> | undefined;

/** Reads Google's sign-in addresses once, and tries again after a failure. */
export function google() {
  const test = testUrl("GOOGLE_ISSUER");
  cached ??= oidc
    .discovery(new URL(test ?? "https://accounts.google.com"), process.env.GOOGLE_CLIENT_ID!, process.env.GOOGLE_CLIENT_SECRET!, undefined, test ? { execute: [oidc.allowInsecureRequests] } : undefined)
    .catch((error) => {
      cached = undefined;
      throw error;
    });
  return cached;
}
