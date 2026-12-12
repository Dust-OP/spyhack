import { IncidentApp } from "@/components/incident-app";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[1480px] px-5 pb-10">
      <header className="mast">
        <div className="brand">
          <svg width="32" height="36" viewBox="0 0 32 36" fill="none" aria-hidden="true">
            <path d="M16 2 30 8v9q0 10-14 17Q2 27 2 17V8Z" stroke="var(--lav)" strokeWidth="2"/>
            <path d="m9 13 7 11 7-11Z" stroke="var(--accent)" strokeWidth="1.5"/>
            {[9,23,16].map(x=><circle key={x} cx={x} cy={x===16?24:13} r="2.5" fill="var(--accent)"/>)}
          </svg>
          SpyHack <span>2026</span>
        </div>
        <span className="demo">Simulation · No live actions</span>
        <label className="mode"><input type="checkbox" id="light-mode"/> Light mode</label>
      </header>
      <div className="intro">
        <p>Northgate Logistics / Fictional case</p>
        <h1>Incident review</h1>
        <span>Choose an incident, see what we still need to find out, then check the evidence before deciding how to respond.</span>
      </div>
      <IncidentApp />
    </main>
  );
}
