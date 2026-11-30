"use client";
import { useState } from "react";
import { Hammer, BookOpen, Fingerprint, Activity, Plus } from "lucide-react";
import { SERENA_AXIOMS, type Axiom } from "@/content/serena";

/** The small drawing beside each value. */
const ICONS: Record<Axiom["icon"], typeof Hammer> = {
  hammer: Hammer,
  "book-open": BookOpen,
  fingerprint: Fingerprint,
  activity: Activity,
};

/**
 * "Values to live by": a list of the four values. Clicking one slides its
 * reflection open underneath (one at a time); clicking again closes it.
 */
export default function Values() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="value-list" aria-label="Explore my values">
      {SERENA_AXIOMS.map((axiom) => {
        const Icon = ICONS[axiom.icon];
        const isOpen = open === axiom.id;
        return (
          <li key={axiom.id} className={`value-item ${isOpen ? "is-open" : ""}`}>
            <button
              className="value-row"
              aria-label={`${isOpen ? "Close" : "Read"} ${axiom.title}`}
              aria-expanded={isOpen}
              aria-controls={`${axiom.id}-reflection`}
              onClick={() => setOpen(isOpen ? null : axiom.id)}
            >
              <span className="value-number">{axiom.number}</span>
              <span className="value-icon" aria-hidden="true">
                <Icon size={18} strokeWidth={1.5} />
              </span>
              <span className="value-heading">
                <span className="value-title">{axiom.title}</span>
                <span className="value-prompt">{axiom.prompt}</span>
              </span>
              <Plus className="value-toggle" size={18} aria-hidden="true" />
            </button>
            {/* always in the page so it can slide; hidden from keyboards and screen readers while closed */}
            <div id={`${axiom.id}-reflection`} className="value-panel" inert={!isOpen} aria-hidden={!isOpen}>
              <div>
                <p className="value-statement">{axiom.statement}</p>
                <p className="value-elaboration">{axiom.elaboration}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
