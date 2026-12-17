/**
 * The franchise request form's rules, shared by the form (instant feedback)
 * and /api/franchise (the check that actually counts).
 */

export const FRANCHISE_FIELDS = ["name", "email", "phone", "message"] as const;
export type FranchiseField = (typeof FRANCHISE_FIELDS)[number];
export type FranchiseRequest = Record<FranchiseField, string>;
export type FranchiseErrors = Partial<Record<FranchiseField, string>>;

export const MAX_LENGTH: Record<FranchiseField, number> = {
  name: 100,
  email: 254,
  phone: 30,
  message: 3000,
};

/** A field no person sees. Bots that fill in everything give themselves away. */
export const HONEYPOT_FIELD = "referinta";

/** Trims and caps whatever came in; anything that isn't text becomes "". */
export function cleanFranchiseRequest(
  raw: Record<string, unknown>,
): FranchiseRequest {
  const clean = {} as FranchiseRequest;
  for (const field of FRANCHISE_FIELDS) {
    const value = raw[field];
    clean[field] =
      typeof value === "string" ? value.trim().slice(0, MAX_LENGTH[field]) : "";
  }
  return clean;
}

export function validateFranchiseRequest(
  data: FranchiseRequest,
): FranchiseErrors {
  const errors: FranchiseErrors = {};

  if (data.name.length < 2) errors.name = "Scrie-ne numele tău.";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    errors.email = "Adresa de e-mail nu pare corectă.";
  }

  const digits = data.phone.replace(/\D/g, "").length;
  if (!/^\+?[\d\s().\-/]+$/.test(data.phone) || digits < 9 || digits > 15) {
    errors.phone = "Numărul de telefon nu pare corect.";
  }

  if (!data.message) errors.message = "Spune-ne câteva cuvinte despre planul tău.";

  return errors;
}
