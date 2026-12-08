import { NextResponse } from "next/server";

type HealthResponse = {
  status: "ok";
  timestamp: string;
  uptimeSec: number;
  version: string | null;
  env: string | null;
};

export async function GET() {
  const body: HealthResponse = {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptimeSec: Math.round(process.uptime()),
    version: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    env: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? null,
  };

  return NextResponse.json(body, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
