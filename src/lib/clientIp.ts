import type { NextRequest } from "next/server";

/** The visitor's IP, as reported by the hosting provider's proxy. */
export function clientIp(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? undefined;
}
