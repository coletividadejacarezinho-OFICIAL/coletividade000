import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSeedData, createMerchant, STORAGE_KEY } from "@/lib/roleta";
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), account: vi.fn() }));
vi.mock("@/lib/account", () => ({ useAccount: mocks.account }));
vi.mock("@/lib/cloud-data", () => ({ readCloudData: mocks.read, writeCloudData: mocks.write }));
import { StoreProvider, useStore } from "@/lib/store";
import { LEGACY_IMPORT_DONE_KEY, rememberDeviceData } from "@/lib/device-cache";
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
it("recovers a committed winner on reopening even with only two participants", async () => {
  const data = createSeedData();
  const draw = data.draws[0];
  if (!draw) throw new Error("Missing draw");
  draw.names = ["Ana", "João"];
  draw.pendingRemoval = "Ana";
  draw.winners = [{ id: "winner", name: "Ana", at: 123 }];
  mocks.read.mockResolvedValue({ data, revision: 2 });
  mocks.write.mockResolvedValue(3);
  render(<StoreProvider><Probe /></StoreProvider>);
  await waitFor(() => expect(store?.current.names).toEqual(["João"]));
  expect(store?.current.winners).toEqual(draw.winners);
  expect(store?.current.pendingRemoval).toBeUndefined();
});
it("keeps failed removal confirmed data and retries on reconnect without a new spin", async () => {
  const data = createSeedData();
  const draw = data.draws[0];
  if (!draw) throw new Error("Missing draw");
  draw.names = ["Ana", "João"];
  draw.pendingRemoval = "Ana";
  mocks.read.mockResolvedValue({ data, revision: 2 });
  mocks.write.mockRejectedValueOnce(Error("Network")).mockResolvedValue(3);
  render(<StoreProvider><Probe /></StoreProvider>);
  await waitFor(() => expect(mocks.write).toHaveBeenCalledOnce());
  expect(store?.current.names).toEqual(["Ana", "João"]);
  expect(store?.current.pendingRemoval).toBe("Ana");
  await act(async () => window.dispatchEvent(new Event("online")));
  await waitFor(() => expect(store?.current.names).toEqual(["João"]));
  expect(mocks.write).toHaveBeenCalledTimes(2);
});
it("does not remove names, draws or merchants before Cloud confirms, or after failure", async () => {
  const data = createSeedData();
  data.merchants = [createMerchant({ name: "Loja" })];
  mocks.read.mockResolvedValue({ data, revision: 2 });
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByText(/Ana Paula/);
  mocks.write.mockRejectedValue(Error("failed"));
  await act(async () => {
    await store?.updateDraw(data.currentDrawId, { names: [] });
    await store?.deleteDraw(data.currentDrawId);
    await store?.deleteMerchant(data.merchants[0]?.id ?? "missing");
  });
  expect(store?.current.names).toEqual(data.draws[0]?.names);
  expect(store?.data.draws).toEqual(data.draws);
  expect(store?.data.merchants).toEqual(data.merchants);
});
it("erase removes draws, names and winners but preserves merchants and settings", async () => {
  const data = createSeedData();
  data.merchants = [createMerchant({ name: "Loja" })];
  data.settings.volume = 0.35;
  mocks.read.mockResolvedValue({ data, revision: 2 });
  mocks.write.mockResolvedValue(3);
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByText(/Ana Paula/);
  await act(async () => {
    await store?.eraseAll();
  });
  expect(store?.data.draws.some((d) => d.id === data.currentDrawId)).toBe(false);
  expect(store?.current.names).toEqual([]);
  expect(store?.current.winners).toEqual([]);
  expect(store?.data.merchants).toEqual(data.merchants);
  expect(store?.data.settings).toEqual(data.settings);
});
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
  expect(localStorage.getItem(LEGACY_IMPORT_DONE_KEY)).toBe("1");
});
it("offers migration only when the device has not handled it yet", async () => {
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
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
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
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  const button = await screen.findByRole("button", { name: "Começar do zero" });
  await act(async () => button.click());
  expect(store?.current.title).toBe("Enigma Premiado");
  expect(store?.current.names).toEqual([]);
  expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  expect(localStorage.getItem(LEGACY_IMPORT_DONE_KEY)).toBe("1");
});
it("keeps existing Cloud data instead of replacing it with a local copy", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createSeedData()));
  const cloud = createSeedData();
  const draw = cloud.draws[0];
  if (!draw) throw new Error("Missing draw");
  draw.names = ["Existing Cloud participant"];
  mocks.read.mockResolvedValue({ data: cloud, revision: 9 });
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByText("Existing Cloud participant");
  expect(mocks.write).not.toHaveBeenCalled();
});
it("does not offer migration to another account after either device decision", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createSeedData()));
  localStorage.setItem(LEGACY_IMPORT_DONE_KEY, "1");
  mocks.account.mockReturnValue({ userId: "account-b", online: true, verified: true });
  mocks.read.mockResolvedValue({ data: null, revision: 0 });
  mocks.write.mockResolvedValue(1);
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await waitFor(() => expect(store?.ready).toBe(true));
  expect(screen.queryByRole("button", { name: "Levar tudo" })).toBeNull();
  expect(store?.current.names).toEqual([]);
});
it("does not consume the migration decision after a failed Cloud save", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(createSeedData()));
  mocks.read.mockResolvedValue({ data: null, revision: 0 });
  mocks.write.mockRejectedValue(new Error("Network"));
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  const button = await screen.findByRole("button", { name: "Levar tudo" });
  await act(async () => button.click());
  expect(localStorage.getItem(LEGACY_IMPORT_DONE_KEY)).toBeNull();
});
it("opens confirmed device data offline and blocks spins and changes", async () => {
  const data = createSeedData();
  rememberDeviceData("account-a", data, 8);
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  mocks.account.mockReturnValue({ userId: "account-a", online: false, verified: false });
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByText(/Ana Paula/);
  expect(store?.canEdit).toBe(false);
  expect(mocks.read).not.toHaveBeenCalled();
  await act(async () => {
    await store?.updateSettings({ volume: 0.2 });
  });
  expect(mocks.write).not.toHaveBeenCalled();
  expect(store?.data.settings.volume).toBe(0.8);
});
it("does not apply external document changes during a recording", async () => {
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await screen.findByText(/Ana Paula/);
  await act(async () => store?.setRecording(true));
  mocks.read.mockClear();
  await act(async () => window.dispatchEvent(new Event("online")));
  expect(mocks.read).not.toHaveBeenCalled();
  expect(store?.recording).toBe(true);
});

it("grava ganhador e vale juntos e impede reativação por cópia antiga", async () => {
  const { issueVoucher } = await import("@/lib/voucher");
  const at = Date.now();
  const vale = issueVoucher({winnerId:"w",name:"Ana",shop:"Loja",address:"",prize:"Suco"},at,7);
  mocks.write.mockImplementation(async (_, rev) => rev + 1);
  render(<StoreProvider><Probe /></StoreProvider>);
  await screen.findByText(/Ana Paula/);
  await act(async () => {
    await store!.updateDraw(store!.current.id, { winners:[{id:"w",name:"Ana",at}] }, vale);
  });
  expect(mocks.write).toHaveBeenCalledOnce();
  const old = store!.data;
  expect(old.vouchers).toEqual([vale]);
  expect(store!.current.winners[0]?.id).toBe(vale.winnerId);
  await act(async () => {
    mocks.write.mockRejectedValueOnce(Error("Conflict"));
    expect(await store!.redeem(vale.code,{action:"Utilizado",at})).toBe(false);
  });
  expect(store!.data.vouchers![0]?.closed).toBeUndefined();
  await act(async () => {
    expect(await store!.redeem(vale.code,{action:"Utilizado",at})).toBe(true);
    await store!.eraseAll();
    await store!.replaceAll(old);
    expect(await store!.redeem(vale.code,{action:"Utilizado",at})).toBe(false);
  });
  expect(store!.data.vouchers![0]?.closed?.action).toBe("Utilizado");
});

it.each(["Utilizado", "Cancelado"] as const)(
  "só permite uma confirmação quando outra tela tenta marcar como %s",
  async (action) => {
    const { issueVoucher } = await import("@/lib/voucher");
    const at = Date.now();
    const vale = issueVoucher(
      { winnerId: "w", name: "Ana", shop: "Loja", address: "", prize: "Suco" }, at, 7,
    );
    const data = { ...createSeedData(), vouchers: [vale] };
    let revision = 2;
    mocks.read.mockImplementation(async () => ({ data: structuredClone(data), revision }));
    mocks.write.mockImplementation(async (next, expected) => {
      await Promise.resolve();
      if (expected !== revision) throw Error("Conflict");
      data.vouchers = next.vouchers;
      return ++revision;
    });
    const tabs: ReturnType<typeof useStore>[] = [];
    function Tab({ index }: { index: number }) {
      tabs[index] = useStore();
      return null;
    }
    render(<>{[0, 1].map(index =>
      <StoreProvider key={index}><Tab index={index} /></StoreProvider>
    )}</>);
    await waitFor(() => expect(tabs.filter(tab => tab.ready)).toHaveLength(2));
    await act(async () => {
      const results = await Promise.all([
        tabs[0]!.redeem(vale.code, { action: "Utilizado", at }),
        tabs[1]!.redeem(vale.code, { action, at }),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
    });
    expect(mocks.write).toHaveBeenCalledTimes(2);
    expect(revision).toBe(3);
    expect(data.vouchers[0]?.closed).toBeDefined();
    await act(async () => window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(tabs.every(tab => tab.data.vouchers?.[0]?.closed)).toBe(true));
    await act(async () => {
      for (const tab of tabs)
        expect(await tab.redeem(vale.code, { action: "Utilizado", at })).toBe(false);
    });
    expect(mocks.write).toHaveBeenCalledTimes(2);
  },
);
