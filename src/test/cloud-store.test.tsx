import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSeedData, STORAGE_KEY } from "@/lib/roleta";
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), account: vi.fn() }));
vi.mock("@/lib/account", () => ({ useAccount: mocks.account }));
vi.mock("@/lib/cloud-data", () => ({ readCloudData: mocks.read, writeCloudData: mocks.write }));
import { StoreProvider, useStore } from "@/lib/store";
let store: ReturnType<typeof useStore> | undefined;
function Probe() {
  store = useStore();
  return <span>{store.current.names.join(",")}</span>;
}
beforeEach(() => {
  vi.clearAllMocks();
  store = undefined;
  localStorage.clear();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  mocks.account.mockReturnValue({ userId: "account-a", email: "owner@gmail.com", online: true });
  mocks.read.mockResolvedValue({ data: createSeedData(), revision: 2 });
});
afterEach(cleanup);
it("does not change participants or call Cloud while offline", async () => {
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByText(/Ana Paula/);
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  let saved: boolean | undefined;
  await act(async () => {
    if (store) saved = await store.updateDraw(store.current.id, { names: ["Changed"] });
  });
  expect(saved).toBe(false);
  expect(mocks.write).not.toHaveBeenCalled();
  expect(store?.current.names[0]).toBe("Ana Paula");
});
it("keeps the existing local copy untouched until and after migration", async () => {
  const data = createSeedData();
  const raw = JSON.stringify(data);
  localStorage.setItem(STORAGE_KEY, raw);
  mocks.read.mockResolvedValue({ data: null, revision: 0 });
  mocks.write.mockResolvedValue(1);
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  const button = await screen.findByRole("button", { name: "Levar tudo" });
  expect(mocks.write).not.toHaveBeenCalled();
  await act(async () => {
    button.click();
  });
  await waitFor(() => expect(mocks.write).toHaveBeenCalledWith(data, 0, "account-a"));
  expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
});
it("offers local migration to every new Google account", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createSeedData()));
  mocks.account.mockReturnValue({ userId: "account-b", email: "member@gmail.com", online: true });
  mocks.read.mockResolvedValue({ data: null, revision: 0 });
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByRole("button", { name: "Levar tudo" });
  expect(mocks.read).toHaveBeenCalledWith("account-b");
  expect(mocks.write).not.toHaveBeenCalled();
});
it("starts a new account without local data with an empty Enigma Premiado", async () => {
  mocks.read.mockResolvedValue({ data: null, revision: 0 });
  mocks.write.mockResolvedValue(1);
  render(<StoreProvider><Probe /></StoreProvider>);
  await waitFor(() => expect(store?.ready).toBe(true));
  expect(store?.current.title).toBe("Enigma Premiado");
  expect(store?.current.names).toEqual([]);
  expect(store?.current.winners).toEqual([]);
  expect(store?.data.merchants).toEqual([]);
});
it("starting from zero preserves the legacy device copy", async () => {
  const raw = JSON.stringify(createSeedData());
  localStorage.setItem(STORAGE_KEY, raw);
  mocks.read.mockResolvedValue({ data: null, revision: 0 });
  mocks.write.mockResolvedValue(1);
  render(<StoreProvider><Probe /></StoreProvider>);
  const button = await screen.findByRole("button", { name: "Começar do zero" });
  await act(async () => button.click());
  expect(store?.current.title).toBe("Enigma Premiado");
  expect(store?.current.names).toEqual([]);
  expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
});
it("keeps existing Cloud data instead of replacing it with a local copy", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createSeedData()));
  const cloud = createSeedData();
  const draw = cloud.draws[0];
  if (!draw) throw new Error("Missing draw");
  draw.names = ["Existing Cloud participant"];
  mocks.read.mockResolvedValue({ data: cloud, revision: 9 });
  render(<StoreProvider><Probe /></StoreProvider>);
  await screen.findByText("Existing Cloud participant");
  expect(mocks.write).not.toHaveBeenCalled();
});
