import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BinaryRain } from "@/components/binary-rain";
import { BrandMark } from "@/components/shell/brand";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Button } from "@/components/ui-kit/button";
import { Input } from "@/components/ui-kit/input";
import { Label } from "@/components/ui-kit/label";
import { cookies } from "next/headers";
import { emailReady, FLOW_COOKIE, googleReady } from "@/lib/auth/config";
import { unseal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  setup: "Sign-in is not set up yet. You can still open the demo.",
  email: "Enter an email address, such as name@example.com.",
  wait: "We have just sent a code to that address. Wait a minute before asking for another.",
  many: "Too many codes were asked for. Try again in an hour.",
  busy: "We have sent all the emails we can today. Try again tomorrow, or open the demo.",
  send: "We could not send the email. Wait a minute, then try again.",
  code: "That code is not right. Check the email and try again.",
  expired: "That sign-in has ended. Start again.",
  service: "Something went wrong on our side. Try again in a minute.",
  cancelled: "Sign-in was cancelled.",
  unverified: "Google has not confirmed that email address, so we cannot use it.",
  failed: "Sign-in did not finish. Start again.",
};

const POINTS = ["Groups alerts into incidents and ranks them", "Checks reports before anyone acts on them", "Leaves every decision to a person"];

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

async function SignIn({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error, step } = await searchParams;
  const withEmail = emailReady(), withGoogle = googleReady();
  const flow = step === "code" ? await unseal<{ key?: string; email?: string }>("login", (await cookies()).get(FLOW_COOKIE)?.value) : null;
  const message = typeof error === "string" ? (ERRORS[error] ?? ERRORS.failed) : withEmail || withGoogle ? null : ERRORS.setup;
  const alert = message && <p role="alert" className="rounded-lg border border-warning px-3 py-2 text-sm text-warning">{message}</p>;

  if (flow?.key)
    return (
      <div className="space-y-5">
        <p className="text-sm text-muted">We sent a 6-digit code to <strong className="text-foreground">{flow.email}</strong>. It works for 10 minutes. If you cannot see it, check your spam folder.</p>
        {alert}
        <form action="/auth/code" method="post" className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="code">Code</Label>
            <Input id="code" name="code" required autoFocus autoComplete="one-time-code" inputMode="numeric" pattern="[0-9 ]*" maxLength={7} className="h-12 text-center font-mono text-2xl! tracking-[.4em]" />
          </div>
          <Button type="submit" className="h-10 w-full">Log in</Button>
        </form>
        <Button asChild variant="link" className="w-full"><a href="/login">Use a different email address</a></Button>
      </div>
    );

  return (
    <div className="space-y-5">
      {alert}
      {withGoogle && (
        <form action="/auth/google" method="post">
          <Button type="submit" variant="outline" className="h-10 w-full"><GoogleMark /> Continue with Google</Button>
        </form>
      )}
      {withGoogle && withEmail && <div className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</div>}
      {withEmail && (
        <form action="/auth/email" method="post" className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" placeholder="name@example.com" className="h-10" />
          </div>
          <Button type="submit" className="h-10 w-full">Email me a code</Button>
          <p className="text-center text-xs text-muted">No password needed. If you are new, this also creates your account.</p>
        </form>
      )}
      <form action="/auth/guest" method="post" className="border-t border-border pt-5">
        <Button type="submit" variant="secondary" className="h-10 w-full">Open the demo without an account</Button>
      </form>
    </div>
  );
}

export default function Login({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid min-h-dvh flex-1 p-2 lg:grid-cols-2">
      <div className="flex flex-col p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-semibold lg:invisible"><BrandMark className="w-6 text-lav" /> CyberSight 2026</p>
          <ThemeToggle />
        </div>
        <div className="m-auto w-full max-w-sm py-8">
          <h1 className="mb-6 text-3xl font-semibold tracking-tight">Log in to CyberSight</h1>
          <Suspense fallback={<div className="h-80" />}><SignIn searchParams={searchParams} /></Suspense>
        </div>
      </div>
      <div className="relative isolate hidden flex-col justify-between overflow-hidden rounded-3xl bg-primary p-10 text-primary-foreground lg:flex">
        <BinaryRain />
        <p className="flex items-center gap-3 text-xl font-semibold"><BrandMark className="w-8" /> CyberSight 2026</p>
        <div>
          <h2 className="max-w-md text-4xl font-semibold tracking-tight text-balance">Find out what is true before you respond.</h2>
          <ul className="mt-6 space-y-3">{POINTS.map((p) => <li key={p} className="flex items-center gap-3"><CircleCheck className="size-5 shrink-0" /> {p}</li>)}</ul>
        </div>
        <p className="text-sm">Northgate Logistics and all of its data are made up.</p>
      </div>
    </main>
  );
}
