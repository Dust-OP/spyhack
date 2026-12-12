import { IncidentApp } from "@/components/incident-app";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-6 py-8">
      <h1 className="text-2xl font-semibold">Which incidents matter, and what is safe to do?</h1>
      <p className="mt-1 mb-6 max-w-2xl text-muted">
        Pick an incident, see what we still need to find out, check whether reports about it are true, then choose a response.
      </p>
      <IncidentApp />
    </main>
  );
}
