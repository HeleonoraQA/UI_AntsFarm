import { NextResponse } from "next/server";
import { readAntFarmData } from "@/lib/ant-farm-store";

type ReadyResponse = {
  status: "ready" | "not_ready";
  timestamp: string;
  checks: {
    dataStore: "ok" | "error";
  };
};

export async function GET() {
  const checks: ReadyResponse["checks"] = {
    dataStore: "ok",
  };

  try {
    const data = await readAntFarmData();
    if (!data || typeof data.queen?.name !== "string") {
      checks.dataStore = "error";
    }
  } catch {
    checks.dataStore = "error";
  }

  const isReady = checks.dataStore === "ok";
  const body: ReadyResponse = {
    status: isReady ? "ready" : "not_ready",
    timestamp: new Date().toISOString(),
    checks,
  };

  return NextResponse.json(body, {
    status: isReady ? 200 : 503,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
