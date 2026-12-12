import { IncidentApp } from "@/components/incident-app";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-6 py-8">
      <h1 className="text-2xl font-semibold">Which incidents matter, and what is safe to do?</h1>
      <p className="mt-1 mb-6 max-w-2xl text-muted">
        Pick an incident, read what reports say about it, check whether that is true, then choose a response.
      </p>
      <IncidentApp />
    </main>
  );
}
