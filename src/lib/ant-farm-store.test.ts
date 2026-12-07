import { beforeEach, describe, expect, it, vi } from "vitest";

const { readFileMock, writeFileMock } = vi.hoisted(() => ({
  readFileMock: vi.fn(),
  writeFileMock: vi.fn(),
}));

vi.mock("fs", () => ({
  promises: {
    readFile: readFileMock,
    writeFile: writeFileMock,
  },
}));

import { normalizeData, readAntFarmData } from "./ant-farm-store";

describe("normalizeData", () => {
  it("returns defaults for corrupted/non-object input (error/boundary)", () => {
    const data = normalizeData(null);

    expect(data.queen.name).toBeTruthy();
    expect(data.workers).toEqual([]);
    expect(data.soldiers).toEqual([]);
    expect(() => new Date(data.updatedAt).toISOString()).not.toThrow();
  });

  it("filters invalid ants and fills missing ids (boundary)", () => {
    const data = normalizeData({
      queen: { name: "  Нова  " },
      workers: [
        { id: "w-1", name: "Аня" },
        { id: "", name: "  " },
        { name: "БезId" },
        "bad",
      ],
      soldiers: [{ id: "s-1", name: "Гром" }, { id: "s-2", name: "" }],
      updatedAt: "2026-02-01T00:00:00.000Z",
    });

    expect(data.queen.name).toBe("Нова");
    expect(data.workers).toEqual([
      { id: "w-1", name: "Аня" },
      { id: "w-3", name: "БезId" },
    ]);
    expect(data.soldiers).toEqual([{ id: "s-1", name: "Гром" }]);
    expect(data.updatedAt).toBe("2026-02-01T00:00:00.000Z");
  });

  it("handles missing queen name and non-array lists (boundary)", () => {
    const data = normalizeData({
      queen: { name: "   " },
      workers: "oops",
      soldiers: { bad: true },
      updatedAt: "",
    });

    expect(data.queen.name).toBeTruthy();
    expect(data.workers).toEqual([]);
    expect(data.soldiers).toEqual([]);
    expect(data.updatedAt).toBeTruthy();
  });
});

describe("readAntFarmData", () => {
  beforeEach(() => {
    readFileMock.mockReset();
    writeFileMock.mockReset();
  });

  it("falls back to default data when file is missing or JSON is corrupted (error path)", async () => {
    readFileMock.mockRejectedValueOnce(new Error("ENOENT"));
    writeFileMock.mockResolvedValueOnce(undefined);

    const missing = await readAntFarmData();
    expect(missing.workers).toEqual([]);
    expect(missing.soldiers).toEqual([]);
    expect(writeFileMock).toHaveBeenCalledTimes(1);

    readFileMock.mockResolvedValueOnce("{not-json");
    writeFileMock.mockResolvedValueOnce(undefined);

    const corrupted = await readAntFarmData();
    expect(corrupted.workers).toEqual([]);
    expect(corrupted.soldiers).toEqual([]);
    expect(writeFileMock).toHaveBeenCalledTimes(2);
  });
});
