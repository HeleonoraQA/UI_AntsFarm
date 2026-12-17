import { NextResponse } from "next/server";
import { getAntFarmStats } from "@/lib/ant-farm";
import { readAntFarmData } from "@/lib/ant-farm-store";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET() {
  try {
    const data = await readAntFarmData();
    const stats = getAntFarmStats(data);

    return NextResponse.json(
      {
        queen: data.queen,
        workers: data.workers,
        soldiers: data.soldiers,
        stats,
        updatedAt: data.updatedAt,
      },
      { status: 200, headers: noStoreHeaders },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load ant farm data" },
      { status: 500, headers: noStoreHeaders },
    );
  }
}
