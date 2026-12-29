"use client";

import { useState } from "react";

/* Reusable elegant accordion row used for the product-page detail
   sections. The open/close transition is CSS-driven (grid-template-rows
   0fr → 1fr) so it animates smoothly and respects the global
   prefers-reduced-motion rule. Collapsed content is visibility:hidden
   so it never steals keyboard focus. */
export default function Accordion({ id, title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className={"acc" + (open ? " open" : "")} id={id}>
      <h3 className="acc-heading">
        <button
          type="button"
          className="acc-toggle"
          id={id + "-btn"}
          aria-expanded={open}
          aria-controls={id + "-panel"}
          onClick={() => setOpen(o => !o)}
        >
          <span>{title}</span>
          <i aria-hidden="true" />
        </button>
      </h3>
      <div
        className="acc-panel"
        id={id + "-panel"}
        role="region"
        aria-labelledby={id + "-btn"}
      >
        <div className="acc-inner">{children}</div>
      </div>
    </section>
  );
}
