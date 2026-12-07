// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutosaver, type SaveResult, type SaveStatus } from "./autosave";

function deferred() {
  let resolve!: (r: SaveResult) => void;
  const promise = new Promise<SaveResult>((r) => (resolve = r));
  return { promise, resolve };
}

describe("createAutosaver", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup(save: (v: string) => Promise<SaveResult>) {
    const statuses: SaveStatus[] = [];
    const saver = createAutosaver<string>({ save, delay: 800, onStatus: (s) => statuses.push(s) });
    return { saver, statuses };
  }

  it("debounces rapid edits into one save of the latest value", async () => {
    const save = vi.fn(async () => ({ ok: true }) as SaveResult);
    const { saver } = setup(save);
    saver.schedule("a");
    await vi.advanceTimersByTimeAsync(400);
    saver.schedule("ab");
    await vi.advanceTimersByTimeAsync(400);
    saver.schedule("abc");
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(800);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("abc");
    expect(saver.getStatus()).toBe("saved");
  });

  it("reports dirty, then saving, then saved", async () => {
    const d = deferred();
    const { saver, statuses } = setup(() => d.promise);
    saver.schedule("x");
    expect(statuses).toEqual(["dirty"]);
    await vi.advanceTimersByTimeAsync(800);
    expect(statuses).toEqual(["dirty", "saving"]);
    d.resolve({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses).toEqual(["dirty", "saving", "saved"]);
  });

  it("goes to error on a failed save and retry resends the same value", async () => {
    const save = vi
      .fn<(v: string) => Promise<SaveResult>>()
      .mockResolvedValueOnce({ ok: false, error: "nope" })
      .mockResolvedValueOnce({ ok: true });
    const { saver } = setup(save);
    saver.schedule("v1");
    await vi.advanceTimersByTimeAsync(800);
    expect(saver.getStatus()).toBe("error");
    await saver.retry();
    expect(save).toHaveBeenLastCalledWith("v1");
    expect(saver.getStatus()).toBe("saved");
  });

  it("treats a thrown save as an error", async () => {
    const { saver } = setup(async () => {
      throw new Error("network");
    });
    saver.schedule("v");
    await vi.advanceTimersByTimeAsync(800);
    expect(saver.getStatus()).toBe("error");
  });

  it("does not run saves concurrently and saves edits made during a save", async () => {
    const first = deferred();
    const save = vi
      .fn<(v: string) => Promise<SaveResult>>()
      .mockImplementationOnce(() => first.promise)
      .mockResolvedValue({ ok: true });
    const { saver } = setup(save);
    saver.schedule("one");
    await vi.advanceTimersByTimeAsync(800);
    saver.schedule("two");
    await vi.advanceTimersByTimeAsync(800);
    expect(save).toHaveBeenCalledTimes(1);
    first.resolve({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith("two");
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.getStatus()).toBe("saved");
  });

  it("flush saves immediately without waiting for the debounce", async () => {
    const save = vi.fn(async () => ({ ok: true }) as SaveResult);
    const { saver } = setup(save);
    saver.schedule("now");
    await saver.flush();
    expect(save).toHaveBeenCalledWith("now");
    await vi.advanceTimersByTimeAsync(2000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("hasUnsavedChanges is true until the save lands", async () => {
    const d = deferred();
    const { saver } = setup(() => d.promise);
    expect(saver.hasUnsavedChanges()).toBe(false);
    saver.schedule("x");
    expect(saver.hasUnsavedChanges()).toBe(true);
    await vi.advanceTimersByTimeAsync(800);
    expect(saver.hasUnsavedChanges()).toBe(true);
    d.resolve({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.hasUnsavedChanges()).toBe(false);
  });
});
