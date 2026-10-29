import type { APIEvent } from "@solidjs/start/server";
import { getRequestIP } from "vinxi/http";
import { hostFromEventLike } from "./site-context-server";

/**
 * The real client address behind the production proxy (FRE-366).
 *
 * Until this existed every analytics writer called `getRequestIP` and only
 * looked at `x-forwarded-for` when it returned null — so behind the
 * production proxy the recorded address was the proxy itself, and all
 * 12,035 addressed rows in VisitorAnalytics carried 127.0.0.1 / ::1.
 *
 * Trust boundary, stated plainly: `x-forwarded-for` is client-controlled
 * text. It is believed only when the direct peer is a loopback address —
 * the production shape, where a same-host proxy (nginx/caddy) terminates
 * TLS and sets the header itself. Anywhere else the direct peer IS the
 * client (dev, direct hit), and a forwarded header from it is ignored as
 * spoofable. The first hop of the header is taken; later hops are the
 * client's own claims.
 */
export function resolveClientIp(event: APIEvent): string | null {
  const direct = getRequestIP(event.nativeEvent);

  if (direct && !isLoopbackAddress(direct)) {
    return direct;
  }

  const forwarded = event.request?.headers?.get?.("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) {
    return first;
  }

  return direct ?? null;
}

export function isLoopbackAddress(ip: string): boolean {
  return (
    ip === "::1" ||
    ip === "::ffff:127.0.0.1" ||
    ip === "127.0.0.1" ||
    ip.startsWith("127.")
  );
}

/**
 * The site the request addressed — the `Host` the client asked for, e.g.
 * `nook.freno.me`. Recorded on every analytics row so a weekly read can
 * scope to one site; without it `/` on nook.freno.me is the same row as
 * `/` on freno.me. Thin alias over the site-context extractor so the
 * analytics writers share one host-parsing implementation with routing.
 */
export function requestHost(event: APIEvent): string | null {
  const header = hostFromEventLike(event);
  if (header) return header;

  // `host` is a forbidden header and some server shapes drop it from
  // `event.request.headers`; the request URL is absolute on the server and
  // carries the same host the client addressed.
  try {
    const url = event.request?.url;
    if (url) return new URL(url).host || null;
  } catch {
    /* noop */
  }
  return null;
}
