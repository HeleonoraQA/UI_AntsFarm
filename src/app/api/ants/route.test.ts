import { beforeEach, describe, expect, it, vi } from "vitest";

const { readAntFarmDataMock } = vi.hoisted(() => ({
  readAntFarmDataMock: vi.fn(),
}));

vi.mock("@/lib/ant-farm-store", () => ({
  readAntFarmData: readAntFarmDataMock,
}));

import { GET } from "./route";

describe("GET /api/ants", () => {
  beforeEach(() => {
    readAntFarmDataMock.mockReset();
  });

  it("returns 200 with ant farm data, computed stats and a no-store header", async () => {
    readAntFarmDataMock.mockResolvedValue({
      queen: { name: "Queenie" },
      workers: [
        { id: "w-1", name: "Worker One" },
        { id: "w-2", name: "Worker Two" },
      ],
      soldiers: [{ id: "s-1", name: "Soldier One" }],
      updatedAt: "2026-12-17T10:00:00.000Z",
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(
      "no-store, no-cache, must-revalidate",
    );
    expect(body).toEqual({
      queen: { name: "Queenie" },
      workers: [
        { id: "w-1", name: "Worker One" },
        { id: "w-2", name: "Worker Two" },
      ],
      soldiers: [{ id: "s-1", name: "Soldier One" }],
      stats: {
        queenCount: 1,
        workersCount: 2,
        soldiersCount: 1,
        total: 4,
      },
      updatedAt: "2026-12-17T10:00:00.000Z",
    });
  });

  it("returns 500 with a safe error body when reading data throws", async () => {
    readAntFarmDataMock.mockRejectedValue(new Error("disk on fire"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(response.headers.get("Cache-Control")).toBe(
      "no-store, no-cache, must-revalidate",
    );
    expect(body).toEqual({ error: "Failed to load ant farm data" });
    expect(JSON.stringify(body)).not.toContain("disk on fire");
    expect(JSON.stringify(body)).not.toContain("stack");
  });

  it("does not leak details when a non-Error value is thrown", async () => {
    readAntFarmDataMock.mockRejectedValue({ secret: "db-password" });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Failed to load ant farm data" });
    expect(JSON.stringify(body)).not.toContain("db-password");
  });
});
