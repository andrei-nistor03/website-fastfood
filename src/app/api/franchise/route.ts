import { NextRequest, NextResponse } from "next/server";
import { clientIp } from "@/lib/clientIp";
import {
  HONEYPOT_FIELD,
  cleanFranchiseRequest,
  validateFranchiseRequest,
} from "@/lib/franchise";

/**
 * Receives the franchise form and hands it to a Google Apps Script web app,
 * which e-mails it. Going through here keeps the script's URL out of the
 * browser, where anyone could copy it and flood the inbox.
 *
 * Env: FRANCHISE_SCRIPT_URL (the web app's /exec URL).
 */

const SCRIPT_URL = process.env.FRANCHISE_SCRIPT_URL;

// Apps Script can take several seconds to wake up.
const TIMEOUT_MS = 25_000;
export const maxDuration = 30;

// How many requests one visitor (IP) can send, and over what period. Kept in
// memory, so a host running several instances counts separately in each; the
// Apps Script has its own hourly cap on top, which holds regardless.
const MAX_PER_VISITOR = 3;
const WINDOW_MS = 10 * 60_000;
const sentByIp = new Map<string, number[]>();

/** Books a slot for this IP, or returns null when it has used them all.
 *  The returned function gives the slot back if nothing was sent. */
function reserveSlot(ip: string | undefined): (() => void) | null {
  if (!ip) return () => {};
  const now = Date.now();
  for (const [key, times] of sentByIp) {
    const recent = times.filter((t) => now - t < WINDOW_MS);
    if (recent.length > 0) sentByIp.set(key, recent);
    else sentByIp.delete(key);
  }
  const times = sentByIp.get(ip) ?? [];
  if (times.length >= MAX_PER_VISITOR) return null;
  sentByIp.set(ip, [...times, now]);
  return () => {
    const current = sentByIp.get(ip) ?? [];
    const i = current.indexOf(now);
    if (i !== -1) sentByIp.set(ip, current.filter((_, j) => j !== i));
  };
}

/** Browsers always name the page's origin on a POST; simple scripts don't. */
function isFromThisSite(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(req.headers.get("origin") ?? "").host === host;
  } catch {
    return false;
  }
}

const failed = (status: number) => NextResponse.json({ ok: false }, { status });

export async function POST(req: NextRequest) {
  if (!isFromThisSite(req)) return failed(403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return failed(400);
  }
  if (!body || typeof body !== "object") return failed(400);
  const raw = body as Record<string, unknown>;

  // Let bots think it worked, so they don't try another way in.
  if (raw[HONEYPOT_FIELD]) return NextResponse.json({ ok: true });

  const data = cleanFranchiseRequest(raw);
  const errors = validateFranchiseRequest(data);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }

  if (!SCRIPT_URL) {
    console.error("[franchise] FRANCHISE_SCRIPT_URL is missing — request not sent.");
    return failed(503);
  }

  const releaseSlot = reserveSlot(clientIp(req));
  if (!releaseSlot) return failed(429);

  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Apps Script answers 200 even when the script crashes (with an HTML error
    // page), so only its own `{ ok: true }` counts as sent.
    const text = await res.text();
    let sent = false;
    try {
      sent = JSON.parse(text)?.ok === true;
    } catch {}
    if (!sent) {
      console.error("[franchise] Apps Script error", res.status, text.slice(0, 500));
      releaseSlot();
      return failed(502);
    }
  } catch (err) {
    console.error("[franchise] Apps Script request failed", err);
    releaseSlot();
    return failed(502);
  }

  return NextResponse.json({ ok: true });
}
