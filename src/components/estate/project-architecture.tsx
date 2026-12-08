"use client";
import { useState } from "react";

export function ProjectArchitecture({
  nodes,
  notes,
}: {
  nodes: string[];
  notes: string[];
}) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="project-architecture">
      <div
        role="group"
        aria-label="Explore conceptual project architecture"
        className="project-nodes"
      >
        {nodes.map((node, index) => (
          <div key={node} className="project-node">
            <button
              type="button"
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
            >
              {node}
            </button>
            {index < nodes.length - 1 && (
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path
                  d="M0 10h35m-6-5 6 5-6 5"
                  fill="none"
                  stroke="currentColor"
                />
              </svg>
            )}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="project-node-note">
        <strong>{nodes[selected]}.</strong> {notes[selected]}
      </p>
      <small>
        Conceptual relationships, not a deployment specification. Select a
        component to explore.
      </small>
    </div>
  );
}
