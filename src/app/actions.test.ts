import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AntFarmData } from "@/lib/ant-farm";

const { readAntFarmDataMock, writeAntFarmDataMock, revalidatePathMock } = vi.hoisted(() => ({
  readAntFarmDataMock: vi.fn(),
  writeAntFarmDataMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}));

vi.mock("@/lib/ant-farm-store", () => ({
  readAntFarmData: readAntFarmDataMock,
  writeAntFarmData: writeAntFarmDataMock,
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

import {
  addAntAction,
  removeAntAction,
  renameAntAction,
  updateQueenNameAction,
} from "./actions";

function makeData(overrides: Partial<AntFarmData> = {}): AntFarmData {
  return {
    queen: { name: "Королева" },
    workers: [{ id: "w-1", name: "Аня" }],
    soldiers: [{ id: "s-1", name: "Гром" }],
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function fd(entries: Record<string, string>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) form.set(key, value);
  return form;
}

describe("ant farm actions (error paths / boundaries)", () => {
  beforeEach(() => {
    readAntFarmDataMock.mockReset();
    writeAntFarmDataMock.mockReset();
    revalidatePathMock.mockReset();
    readAntFarmDataMock.mockResolvedValue(makeData());
    writeAntFarmDataMock.mockResolvedValue(undefined);
  });

  it("rejects empty queen name", async () => {
    const result = await updateQueenNameAction(fd({ name: "   " }));

    expect(result).toEqual({ ok: false, error: "Введите имя королевы." });
    expect(writeAntFarmDataMock).not.toHaveBeenCalled();
  });

  it("rejects adding an ant with empty name (error path)", async () => {
    const result = await addAntAction(fd({ name: "", type: "worker" }));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/имя/i);
    expect(writeAntFarmDataMock).not.toHaveBeenCalled();
  });

  it("rejects adding an ant with invalid role/type (boundary)", async () => {
    const result = await addAntAction(fd({ name: "Тест", type: "dragon" }));

    expect(result).toEqual({ ok: false, error: "Выберите тип муравья." });
    expect(writeAntFarmDataMock).not.toHaveBeenCalled();
  });

  it("rejects remove with invalid params (error path)", async () => {
    const result = await removeAntAction(fd({ id: "", type: "worker" }));

    expect(result).toEqual({ ok: false, error: "Некорректные данные." });
    expect(writeAntFarmDataMock).not.toHaveBeenCalled();
  });

  it("returns not found when renaming a missing ant (error path)", async () => {
    const result = await renameAntAction(
      fd({ id: "missing", type: "worker", name: "Новое имя" }),
    );

    expect(result).toEqual({ ok: false, error: "Муравей не найден." });
    expect(writeAntFarmDataMock).not.toHaveBeenCalled();
  });

  it("removes an existing ant (happy path/control)", async () => {
    const result = await removeAntAction(fd({ id: "w-1", type: "worker" }));

    expect(result).toEqual({ ok: true });
    expect(writeAntFarmDataMock).toHaveBeenCalledTimes(1);
    const saved = writeAntFarmDataMock.mock.calls[0][0] as AntFarmData;
    expect(saved.workers).toEqual([]);
  });
});
