"use client";

import { useEffect, useState } from "react";

/** The company's only contact address; change it here and it changes everywhere. */
const CONTACT_EMAIL = "office@utopiaburger.ro";

const SHOWN_MS = 2000;

/** The contact address, which copies itself when clicked and says so. Sits on its
 *  own line, so the "Copiat!" beside it never covers any text. */
export default function CopyEmail({
  className = "hover:text-u-white",
}: {
  /** Colours for the surface it sits on. */
  className?: string;
}) {
  // Counts copies rather than flagging one, so clicking again while "Copiat!"
  // is showing restarts its timer.
  const [copies, setCopies] = useState(0);

  useEffect(() => {
    if (copies === 0) return;
    const timer = setTimeout(() => setCopies(0), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copies]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopies((n) => n + 1);
    } catch {
      // No clipboard access (old browser, blocked): open the mail app instead.
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  return (
    <span className="relative mt-1 block w-fit">
      <button
        type="button"
        onClick={copy}
        title="Copiază adresa"
        className={`cursor-pointer underline underline-offset-2 ${className}`}
      >
        {CONTACT_EMAIL}
      </button>
      <span
        role="status"
        className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2"
      >
        {copies > 0 && (
          <span className="u-band -rotate-2 bg-u-yellow text-[0.85rem] text-u-black">
            Copiat!
          </span>
        )}
      </span>
    </span>
  );
}
