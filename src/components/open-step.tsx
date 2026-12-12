"use client";

import Link from "next/link";
import { openIncident, setStep } from "@/lib/use-case";
import { link } from "./ui";

/** Opens one step of an incident in the live app. */
export function OpenStep({ incident, step, children }: { incident: string; step: number; children: string }) {
  return (
    <Link href="/incidents" className={`text-sm ${link}`} onClick={() => { openIncident(incident); setStep(step); }}>
      {children}
    </Link>
  );
}
