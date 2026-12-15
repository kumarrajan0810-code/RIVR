import { NextResponse } from "next/server";
import type { ProviderHealthStatus } from "@/providers/core/types";
import {
  PROVIDER_PROBE_TARGETS,
  classifyProviderLatency,
  type ProviderHealthEntry,
  type ProviderProbeTarget,
} from "@/providers/health";

const CACHE_TTL_MS = 180_000;
const PROBE_TIMEOUT_MS = 4_500;
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let cachedPayload: { checkedAt: number; health: Record<string, ProviderHealthEntry> } | null = null;
let inFlightProbe: Promise<Record<string, ProviderHealthEntry> | null> | null = null;

const STATUS_SEVERITY: Record<ProviderHealthStatus, number> = {
  fast: 0,
  moderate: 1,
  slow: 2,
  down: 3,
};

function capHealthStatus(
  status: ProviderHealthStatus,
  maxAllowed?: ProviderHealthStatus
): ProviderHealthStatus {
  if (!maxAllowed) return status;
  return STATUS_SEVERITY[status] < STATUS_SEVERITY[maxAllowed] ? maxAllowed : status;
}

async function timedFetch(
  url: string,
  extraHeaders?: Record<string, string>
): Promise<{ status: number; latencyMs: number; ok: boolean }> {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      headers: {
        "User-Agent": USER_AGENT,
        ...extraHeaders,
      },
    });
    const latencyMs = Date.now() - started;
    const text = await res.text().catch(() => "");
    const snippet = text.slice(0, 1200);
    const isCfChallenge =
      snippet.includes("cf-chl") || snippet.includes("<title>Just a moment...</title>");
    return {
      status: res.status,
      latencyMs,
      ok: res.status >= 200 && res.status < 400 && !isCfChallenge,
    };
  } catch {
    return {
      status: 0,
      latencyMs: Date.now() - started,
      ok: false,
    };
  }
}

async function probeTarget(target: ProviderProbeTarget): Promise<ProviderHealthEntry> {
  const [embedRes, backendRes] = await Promise.all([
    timedFetch(target.url),
    target.backendUrl ? timedFetch(target.backendUrl, target.backendHeaders) : Promise.resolve(null),
  ]);

  const embedReachable =
    embedRes.ok || (Boolean(target.allowEmbed403AsSlow) && embedRes.status === 403);
  let combinedOk = embedReachable;
  let effectiveLatency = embedRes.latencyMs;

  if (backendRes) {
    const backendReachable =
      backendRes.ok || (Boolean(target.allowBackend403AsReachable) && backendRes.status === 403);
    combinedOk = combinedOk && backendReachable;
    effectiveLatency = Math.max(embedRes.latencyMs, backendRes.latencyMs);
  }

  let status = classifyProviderLatency(combinedOk, effectiveLatency);
  if (target.allowEmbed403AsSlow && embedRes.status === 403 && combinedOk) {
    status = "slow";
  }
  status = capHealthStatus(status, target.maxHealthStatus);

  return {
    provider: target.provider,
    status,
    latencyMs: effectiveLatency,
    httpStatus: embedRes.status,
    ok: combinedOk,
  };
}

async function runAllProbes(): Promise<Record<string, ProviderHealthEntry> | null> {
  const results = await Promise.all(PROVIDER_PROBE_TARGETS.map((target) => probeTarget(target)));
  // If every single host failed with network status 0, the server lacks outbound network/DNS.
  // Return null so callers fall back cleanly instead of falsely marking all embeds down.
  const anyReachable = results.some((entry) => entry.httpStatus > 0 || entry.ok);
  if (!anyReachable) {
    return null;
  }

  const healthMap: Record<string, ProviderHealthEntry> = {};
  for (const entry of results) {
    healthMap[entry.provider] = entry;
  }
  cachedPayload = { checkedAt: Date.now(), health: healthMap };
  return healthMap;
}

export async function GET() {
  const now = Date.now();
  if (cachedPayload && now - cachedPayload.checkedAt < CACHE_TTL_MS) {
    return NextResponse.json(cachedPayload, {
      headers: { "Cache-Control": "public, max-age=180" },
    });
  }

  if (!inFlightProbe) {
    inFlightProbe = runAllProbes().finally(() => {
      inFlightProbe = null;
    });
  }

  const health = await inFlightProbe;
  if (!health) {
    return NextResponse.json(
      { checkedAt: now, health: null, reason: "server-offline" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { checkedAt: cachedPayload?.checkedAt ?? now, health },
    { headers: { "Cache-Control": "public, max-age=180" } }
  );
}
