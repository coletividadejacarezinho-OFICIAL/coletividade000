import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
const toast = vi.hoisted(() => ({ success: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
import { RestoreBackupSheet } from "@/components/app/RestoreBackupSheet";
import { createSeedData } from "@/lib/roleta";
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const preview = {
  data: createSeedData(),
  draws: 12,
  names: 340,
  merchants: 8,
  createdAt: Date.UTC(2026, 10, 15, 12),
};
it("cancel never saves, and restore waits for Cloud confirmation", async () => {
  const cancel = vi.fn();
  let finish: ((v: boolean) => void) | undefined;
  const restore = vi.fn(
    () =>
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
  );
  render(<RestoreBackupSheet preview={preview} onCancel={cancel} onRestore={restore} />);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(restore).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /^Restaurar$/ }));
  expect(restore).toHaveBeenCalledWith(preview);
  expect(toast.success).not.toHaveBeenCalled();
  await act(async () => finish?.(true));
  expect(toast.success).toHaveBeenCalledOnce();
});
it("a rejected save does not report restoration success", async () => {
  const restore = vi.fn().mockResolvedValue(false);
  render(<RestoreBackupSheet preview={preview} onCancel={vi.fn()} onRestore={restore} />);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /^Restaurar$/ })));
  expect(toast.success).not.toHaveBeenCalled();
});
