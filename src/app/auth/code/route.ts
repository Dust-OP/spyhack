import type { NextRequest } from "next/server";
import { signInWithEmail } from "@/lib/auth/accounts";
import { FLOW_COOKIE } from "@/lib/auth/config";
import { checkCode } from "@/lib/auth/email-code";
import { fromOurSite, goTo, signedIn } from "@/lib/auth/respond";
import { unseal } from "@/lib/auth/session";

/** Checks the code from the email and signs the person in. */
export async function POST(request: NextRequest) {
  if (!fromOurSite(request)) return goTo(request, "/login?error=failed");
  const flow = await unseal<{ key?: string }>("login", request.cookies.get(FLOW_COOKIE)?.value);
  if (!flow?.key) return goTo(request, "/login?error=expired");
  try {
    const checked = await checkCode(flow.key, (await request.formData()).get("code"));
    if ("problem" in checked) return goTo(request, checked.problem === "code" ? "/login?step=code&error=code" : `/login?error=${checked.problem}`);
    return await signedIn(request, await signInWithEmail(checked.email));
  } catch (error) {
    console.error("Could not finish email sign-in:", error);
    return goTo(request, "/login?step=code&error=service");
  }
}
