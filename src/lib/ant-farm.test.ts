import { describe, expect, it } from "vitest";
import { createAntId, getAntFarmStats, type AntFarmData } from "./ant-farm";

function makeData(overrides: Partial<AntFarmData> = {}): AntFarmData {
  return {
    queen: { name: "Королева" },
    workers: [],
    soldiers: [],
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("getAntFarmStats", () => {
  it("returns correct totals for a normal colony", () => {
    const stats = getAntFarmStats(
      makeData({
        workers: [
          { id: "w-1", name: "Аня" },
          { id: "w-2", name: "Борис" },
        ],
        soldiers: [{ id: "s-1", name: "Гром" }],
      }),
    );

    expect(stats).toEqual({
      queenCount: 1,
      workersCount: 2,
      soldiersCount: 1,
      total: 4,
    });
  });

  it("handles empty workers and soldiers (boundary)", () => {
    const stats = getAntFarmStats(makeData());

    expect(stats).toEqual({
      queenCount: 1,
      workersCount: 0,
      soldiersCount: 0,
      total: 1,
    });
  });
});

describe("createAntId", () => {
  it("creates ids with the expected prefix", () => {
    expect(createAntId("worker").startsWith("w-")).toBe(true);
    expect(createAntId("soldier").startsWith("s-")).toBe(true);
  });

  it("creates unique ids (boundary)", () => {
    const ids = new Set(Array.from({ length: 20 }, () => createAntId("worker")));
    expect(ids.size).toBe(20);
  });
});
