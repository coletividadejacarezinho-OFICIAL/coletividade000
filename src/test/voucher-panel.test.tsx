import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, it, vi, expect } from "vitest";
import { issueVoucher } from "@/lib/voucher";
import { VoucherPanel } from "@/components/VoucherPanel";
const item = issueVoucher(
  { name: "Ana", winnerId: "w", prize: "Café", address: "", shop: "Loja" },
  Date.now(),
  7,
);
const redeem = vi.fn();
const file = new File(["PNG"], "Vale.png", { type: "image/png" });
vi.mock("@/lib/store", () => ({
  useStore: () => ({
    data: { vouchers: [item] },
    current: { winners: [{ id: "w" }] },
    canEdit: true,
    redeem,
  }),
}));
vi.mock("@/lib/voucherTime.functions", () => ({ voucherTime: async () => Date.now() }));
vi.mock("@/components/voucherImage", () => ({ voucherImage: async () => file }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("compartilha somente a imagem, consulta o código e recusa baixa sem confirmação", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share, canShare: () => true });
  vi.stubGlobal("confirm", () => true);
  vi.stubGlobal(
    "URL",
    class extends URL {
      static override createObjectURL() {
        return "blob:mock";
      }
      static override revokeObjectURL() {}
    },
  );
  render(<VoucherPanel />);
  fireEvent.click(screen.getByText("Ver vale"));
  fireEvent.click(await screen.findByText(/Compartilhar •/));
  expect(share).toHaveBeenCalledWith({ files: [file] });
  const input = screen.getByPlaceholderText(/Digite ou cole/);
  fireEvent.change(input, { target: { value: "errado" } });
  expect(screen.queryByText("Confirmar retirada")).toBeNull();
  fireEvent.change(input, { target: { value: item.code.toLowerCase().replaceAll("-", "") } });
  redeem.mockResolvedValueOnce(false);
  fireEvent.click(screen.getByText("Confirmar retirada"));
  await screen.findByText(/Sem confirmação/);
  expect(redeem).toHaveBeenCalledWith(item.code, expect.objectContaining({ action: "Utilizado" }));
  redeem.mockResolvedValueOnce(true);
  fireEvent.click(screen.getByText("Confirmar retirada"));
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toContain("Retirada confirmada"),
  );
});
