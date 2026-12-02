import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let val = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    val = (val << 8) | n;
  }
  return val >>> 0;
}

function inIpv4Cidr(ipInt: number, base: string, maskBits: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!ip) return true;

  // Strip IPv6 zone index (e.g. fe80::1%eth0)
  const cleanIp = ip.split("%")[0];

  // IPv4-mapped IPv6 (::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (cleanIp.startsWith("::ffff:")) {
    const tail = cleanIp.slice(7);
    if (net.isIPv4(tail)) {
      return isPrivateOrReservedIp(tail);
    }
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(tail);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const mapped = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIp(mapped);
    }
    return true;
  }

  if (net.isIPv4(cleanIp)) {
    const ipInt = ipv4ToInt(cleanIp);
    if (ipInt === null) return true;
    return (
      inIpv4Cidr(ipInt, "0.0.0.0", 8) ||       // Unspecified / "this network"
      inIpv4Cidr(ipInt, "10.0.0.0", 8) ||      // RFC1918
      inIpv4Cidr(ipInt, "100.64.0.0", 10) ||   // CGNAT
      inIpv4Cidr(ipInt, "127.0.0.0", 8) ||     // Loopback
      inIpv4Cidr(ipInt, "169.254.0.0", 16) ||  // Link-local & cloud metadata
      inIpv4Cidr(ipInt, "172.16.0.0", 12) ||   // RFC1918
      inIpv4Cidr(ipInt, "192.168.0.0", 16) ||  // RFC1918
      inIpv4Cidr(ipInt, "224.0.0.0", 4) ||     // Multicast
      inIpv4Cidr(ipInt, "240.0.0.0", 4)        // Reserved
    );
  }

  if (net.isIPv6(cleanIp)) {
    if (cleanIp === "::" || cleanIp === "::1") return true;
    // Expand first hextet for prefix checks
    const first = cleanIp.split(":")[0];
    if (!first) return true;
    const firstVal = parseInt(first, 16);
    if (Number.isNaN(firstVal)) return true;
    // fc00::/7 (Unique Local Address)
    if ((firstVal & 0xfe00) === 0xfc00) return true;
    // fe80::/10 (Link-Local)
    if ((firstVal & 0xffc0) === 0xfe80) return true;
    // ff00::/8 (Multicast)
    if ((firstVal & 0xff00) === 0xff00) return true;
    return false;
  }

  return true;
}

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfBlockedError";
  }
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    throw new SsrfBlockedError("Invalid URL");
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    throw new SsrfBlockedError("Only http:// and https:// URLs are allowed");
  }
  if (target.username || target.password) {
    throw new SsrfBlockedError("Credentials in URL are not allowed");
  }

  const host = target.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    throw new SsrfBlockedError("Private or internal hostnames are blocked");
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new SsrfBlockedError("Private or reserved IP addresses are blocked");
    }
    return target;
  }

  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new SsrfBlockedError("Could not resolve target hostname");
  }

  if (!records || records.length === 0) {
    throw new SsrfBlockedError("Hostname resolved to zero addresses");
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new SsrfBlockedError("Target resolved to a private or reserved IP address");
    }
  }

  return target;
}

async function readBodyCapped(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) {
    const txt = await res.text();
    return txt.slice(0, maxBytes);
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    const remaining = maxBytes - total;
    if (remaining <= 0) {
      await reader.cancel().catch(() => {});
      break;
    }
    if (value.byteLength > remaining) {
      chunks.push(value.subarray(0, remaining));
      total += remaining;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }

  return Buffer.concat(chunks, total).toString("utf-8");
}

export async function safeFetchTimed(
  rawUrl: string,
  init?: RequestInit,
  timeoutMs = 15000,
  maxBytes = 1_500_000
): Promise<{ status: number; ms: number; headers: Headers; text: string; finalUrl: string }> {
  const MAX_REDIRECTS = 3;
  let currentUrl = (await assertSafePublicUrl(rawUrl)).toString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetch(currentUrl, {
        ...init,
        signal: controller.signal,
        redirect: "manual",
        headers: {
          "User-Agent": "VeriVibe-Web/2.0 (server-side probe)",
          ...(init?.headers || {}),
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        await res.body?.cancel().catch(() => {});
        if (!location || hop === MAX_REDIRECTS) {
          return {
            status: res.status,
            ms: Date.now() - start,
            headers: res.headers,
            text: "",
            finalUrl: currentUrl,
          };
        }
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = (await assertSafePublicUrl(nextUrl)).toString();
        continue;
      }

      const text = await readBodyCapped(res, maxBytes);
      return {
        status: res.status,
        ms: Date.now() - start,
        headers: res.headers,
        text,
        finalUrl: currentUrl,
      };
    }
    throw new SsrfBlockedError("Too many redirects");
  } finally {
    clearTimeout(timer);
  }
}
