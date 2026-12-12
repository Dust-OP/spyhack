import type { NextRequest } from "next/server";
import { emailReady } from "@/lib/auth/config";
import { normEmail, startCode } from "@/lib/auth/email-code";
import { fromOurSite, goTo, setFlow } from "@/lib/auth/respond";

/** Emails a 6-digit code to the address in the form. */
export async function POST(request: NextRequest) {
  if (!emailReady()) return goTo(request, "/login?error=setup");
  if (!fromOurSite(request)) return goTo(request, "/login?error=failed");
  const email = normEmail((await request.formData()).get("email"));
  if (!email) return goTo(request, "/login?error=email");
  try {
    const started = await startCode(email, request.headers.get("x-real-ip") ?? "unknown");
    if ("problem" in started) return goTo(request, `/login?error=${started.problem}`);
    return await setFlow(request, goTo(request, "/login?step=code"), { key: started.key, email });
  } catch (error) {
    console.error("Could not start email sign-in:", error);
    return goTo(request, "/login?error=service");
  }
}
