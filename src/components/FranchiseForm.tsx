"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import CopyEmail from "./CopyEmail";
import {
  FRANCHISE_FIELDS,
  HONEYPOT_FIELD,
  MAX_LENGTH,
  cleanFranchiseRequest,
  validateFranchiseRequest,
  type FranchiseErrors,
  type FranchiseField,
} from "@/lib/franchise";

type Status = "idle" | "sending" | "sent" | "failed" | "limited";

const INPUTS: {
  name: Exclude<FranchiseField, "message">;
  label: string;
  type: string;
  autoComplete: string;
  wide?: boolean;
}[] = [
  { name: "name", label: "Nume", type: "text", autoComplete: "name", wide: true },
  { name: "email", label: "E-mail", type: "email", autoComplete: "email" },
  { name: "phone", label: "Telefon", type: "tel", autoComplete: "tel" },
];

const control =
  "mt-2 block w-full rounded-none border-[3px] bg-u-white/[0.06] px-4 py-3 text-[1.05rem] text-u-white transition-colors duration-150";

export default function FranchiseForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<FranchiseErrors>({});
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const startedOver = useRef(false);

  // The form (and the focused button with it) is gone once it's sent, so move
  // focus to the confirmation — that is also what reads it out.
  useEffect(() => {
    if (status === "sent") thanks.current?.focus();
    // …and back to the first field when they choose to write again.
    if (status === "idle" && startedOver.current) {
      startedOver.current = false;
      form.current?.querySelector<HTMLElement>("#franciza-name")?.focus();
    }
  }, [status]);

  const showErrors = (next: FranchiseErrors) => {
    setErrors(next);
    const first = FRANCHISE_FIELDS.find((field) => next[field]);
    if (first) form.current?.querySelector<HTMLElement>(`#franciza-${first}`)?.focus();
  };

  const clearError = (field: FranchiseField) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;

    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const data = cleanFranchiseRequest(raw);
    const found = validateFranchiseRequest(data);
    showErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus("idle");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/franchise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, [HONEYPOT_FIELD]: raw[HONEYPOT_FIELD] }),
      });
      setStatus(res.ok ? "sent" : res.status === 429 ? "limited" : "failed");
    } catch {
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <div
        ref={thanks}
        tabIndex={-1}
        className="flex h-full min-h-[320px] flex-col items-start justify-center gap-6 outline-none"
      >
        <h3 className="u-band -rotate-2 bg-u-red text-[clamp(1.7rem,5vw,2.624rem)] text-u-white">
          Am primit!
        </h3>
        <p className="max-w-[34ch] text-[1.15rem] text-u-white/80">
          Mulțumim pentru interes. Citim mesajul tău și te contactăm noi.
        </p>
        <button
          type="button"
          onClick={() => {
            startedOver.current = true;
            setStatus("idle");
          }}
          className="cursor-pointer border-[3px] border-u-white bg-transparent px-5 py-3 font-display text-[1rem] font-black uppercase leading-none tracking-[-0.015em] text-u-white transition-colors duration-150 hover:bg-u-white hover:text-u-black"
        >
          Trimite încă un mesaj
        </button>
      </div>
    );
  }

  const fieldProps = (name: FranchiseField) => ({
    id: `franciza-${name}`,
    name,
    required: true,
    maxLength: MAX_LENGTH[name],
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `franciza-${name}-eroare` : undefined,
    onChange: () => clearError(name),
    className: `${control} ${
      errors[name] ? "border-u-red" : "border-u-white/40 hover:border-u-white"
    }`,
  });

  const errorText = (name: FranchiseField) =>
    errors[name] && (
      <p
        id={`franciza-${name}-eroare`}
        className="mt-2 text-[0.95rem] font-bold text-u-yellow"
      >
        {errors[name]}
      </p>
    );

  return (
    <form
      ref={form}
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="relative grid grid-cols-1 gap-5 [color-scheme:dark] sm:grid-cols-2"
    >
      {INPUTS.map(({ name, label, type, autoComplete, wide }) => (
        <div key={name} className={wide ? "sm:col-span-2" : ""}>
          <label htmlFor={`franciza-${name}`} className="u-eyebrow">
            {label}
          </label>
          <input type={type} autoComplete={autoComplete} {...fieldProps(name)} />
          {errorText(name)}
        </div>
      ))}

      <div className="sm:col-span-2">
        <label htmlFor="franciza-message" className="u-eyebrow">
          Mesaj
        </label>
        <textarea
          rows={7}
          placeholder="Dă-ne câteva detalii despre planul tău și te contactăm cât mai repede."
          {...fieldProps("message")}
          className={`${fieldProps("message").className} resize-y placeholder:text-u-white/55`}
        />
        {errorText("message")}
      </div>

      {/* Honeypot — see lib/franchise.ts. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <input
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col items-start gap-5 sm:col-span-2">
        {/* The hero buttons' recipe, with a white shadow: ink would vanish here. */}
        <button
          type="submit"
          aria-disabled={status === "sending"}
          className="cursor-pointer border-[3px] border-u-ink bg-u-red px-7 py-4 font-display text-[clamp(1.1rem,2.6vw,1.55rem)] font-black uppercase leading-none tracking-[-0.015em] text-u-white shadow-[6px_6px_0_0_#fff] transition-all duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_#fff] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none aria-disabled:pointer-events-none aria-disabled:opacity-60 md:px-9 md:py-5"
        >
          {status === "sending" ? "Se trimite…" : "Trimite cererea"}
        </button>

        <div role="status">
          {(status === "failed" || status === "limited") && (
            <p className="font-bold text-u-yellow">
              {status === "limited"
                ? "Ai trimis deja mai multe mesaje. Mai încearcă peste câteva minute sau scrie-ne la:"
                : "Mesajul nu a plecat. Mai încearcă o dată sau scrie-ne la:"}
              <CopyEmail />
            </p>
          )}
        </div>

        <p className="text-[0.9rem] text-u-white/65">
          Folosim datele doar ca să îți răspundem. Detalii în{" "}
          <a
            href="/politica-de-confidentialitate"
            className="underline underline-offset-2 hover:text-u-yellow"
          >
            politica de confidențialitate
          </a>
          .
        </p>
      </div>
    </form>
  );
}
