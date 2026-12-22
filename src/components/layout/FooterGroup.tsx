"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./Footer.module.css";

export function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <section className={styles.group} data-open={open}>
      <h2>
        <span>{title}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {title} <ChevronDown size={18} aria-hidden="true" />
        </button>
      </h2>
      <div id={id}>{children}</div>
    </section>
  );
}
