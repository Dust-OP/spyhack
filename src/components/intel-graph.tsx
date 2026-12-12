"use client";

import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ENTITY_TYPES, type Entity, type Link } from "@/lib/entities";

const TONE = {
  hostile: { label: "attack reported", colour: "var(--critical)" },
  safe: { label: "known system", colour: "var(--accent)" },
  neutral: { label: "named together", colour: "var(--muted)" },
};

export function IntelGraph({ entities, links }: { entities: (Entity & { reports: string[] })[]; links: Link[] }) {
  const columns = ENTITY_TYPES.map((t) => entities.filter((e) => e.type === t)).filter((c) => c.length);
  const tallest = Math.max(1, ...columns.map((c) => c.length));
  const nodes: Node[] = columns.flatMap((column, x) =>
    column.map((e, y) => ({
      id: e.name,
      position: { x: x * 300, y: (y + (tallest - column.length) / 2) * 120 + (x % 2) * 40 },
      data: {
        label: (
          <>
            <span className="block text-sm">{e.name}</span>
            <span className="block text-xs text-muted">{e.type}, {e.reports.join(" ")}</span>
          </>
        ),
      },
      sourcePosition: "right" as Node["sourcePosition"],
      targetPosition: "left" as Node["targetPosition"],
      style: { background: "var(--panel)", color: "var(--foreground)", border: "1px solid var(--border)", width: 190 },
    })),
  );
  const column = new Map(columns.flatMap((c, x) => c.map((e) => [e.name, x] as const)));
  const edges: Edge[] = links.map((l) => {
    const [source, target] = column.get(l.from)! <= column.get(l.to)! ? [l.from, l.to] : [l.to, l.from];
    return {
      id: `${l.from}|${l.to}|${l.tone}`,
      source,
      target,
      // Two reports can disagree about the same pair, so draw each tone on its own path.
      type: l.tone === "hostile" ? "straight" : "default",
      style: { stroke: TONE[l.tone].colour, strokeWidth: l.tone === "neutral" ? 1 : 2 },
    };
  });

  return (
    <>
      <div className="h-[460px] rounded border border-border bg-background">
        <ReactFlow key={nodes.map((n) => n.id).join()} style={{ background: "var(--background)" }} defaultNodes={nodes} edges={edges} fitView forceColorMode="dark" minZoom={0.2} nodesConnectable={false}>
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <ul className="mt-3 flex flex-wrap gap-5 text-sm text-muted">
        {Object.values(TONE).map((t) => (
          <li key={t.label} className="flex items-center gap-2">
            <span className="h-0.5 w-5" style={{ background: t.colour }} />
            {t.label}
          </li>
        ))}
      </ul>
    </>
  );
}
