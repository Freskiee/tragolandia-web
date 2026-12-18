"use client";

import { useId, useRef, type ReactNode } from "react";

type SectionButtonProps = {
  title: string;
  className?: string;
  onDismiss?: () => void;
  children: ReactNode;
  content: ReactNode;
};

export function SectionButton({
  title,
  className,
  children,
  content,
  onDismiss,
}: SectionButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  function showSection() {
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={showSection}>
        {children}
      </button>
      <dialog
        ref={dialog}
        onClose={onDismiss}
        closedby="any"
        aria-labelledby={titleId}
        className="m-auto max-h-[85svh] w-[min(92%,33rem)] overscroll-contain rounded-3xl border border-white/20 bg-night text-cream backdrop:bg-black/75"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-white/15 bg-night px-5 py-4">
          <h2 id={titleId} className="font-display text-2xl font-normal text-sun sm:text-3xl">
            {title}
          </h2>
          <form method="dialog">
            <button
              aria-label="Cerrar"
              className="grid size-11 place-items-center rounded-full bg-sun text-2xl text-night"
            >
              ×
            </button>
          </form>
        </div>
        <div className="p-5 text-left sm:p-7">{content}</div>
      </dialog>
    </>
  );
}
