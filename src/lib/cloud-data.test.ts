import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "./roleta";
const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: mocks.rpc,
    storage: {
      from: () => ({ upload: mocks.upload, download: mocks.download, remove: mocks.remove }),
    },
  },
}));
import { clearCloudImages, packCloudData, unpackCloudData, writeCloudData } from "./cloud-data";
beforeEach(() => {
  vi.clearAllMocks();
  clearCloudImages();
});
describe("individual Cloud data", () => {
  it("removes an old logo only after a confirmed save and never one still in use", async () => {
    const data = createSeedData();
    data.merchants = [
      {
        id: "shop",
        name: "Loja",
        logo: "storage:account-a/old.png",
        address: "",
        contact: "",
        createdAt: 1,
      },
    ];
    mocks.download.mockResolvedValue({ data: null, error: Error("unavailable") });
    await unpackCloudData(data, "account-a");
    mocks.rpc.mockResolvedValue({ data: null, error: Error("save failed") });
    await expect(writeCloudData({ ...data, merchants: [] }, 1, "account-a")).rejects.toThrow();
    expect(mocks.remove).not.toHaveBeenCalled();
    mocks.rpc.mockResolvedValue({ data: 2, error: null });
    await writeCloudData(data, 1, "account-a");
    expect(mocks.remove).not.toHaveBeenCalled();
    mocks.remove.mockResolvedValue({ error: null });
    await writeCloudData({ ...data, merchants: [] }, 2, "account-a");
    expect(mocks.remove).toHaveBeenCalledWith(["account-a/old.png"]);
  });
  it("cleans a replaced logo and retries failed cleanup on the next confirmed save", async () => {
    const data = createSeedData();
    data.merchants = [
      {
        id: "shop",
        name: "Loja",
        logo: "storage:account-a/old.png",
        address: "",
        contact: "",
        createdAt: 1,
      },
    ];
    mocks.download.mockResolvedValue({ data: null, error: Error("unavailable") });
    await unpackCloudData(data, "account-a");
    const next = {
      ...data,
      merchants: data.merchants.map((m) => ({ ...m, logo: "storage:account-a/new.png" })),
    };
    mocks.rpc.mockResolvedValue({ data: 2, error: null });
    mocks.remove
      .mockResolvedValueOnce({ error: Error("network") })
      .mockResolvedValue({ error: null });
    await expect(writeCloudData(next, 1, "account-a")).resolves.toBe(2);
    await writeCloudData(next, 2, "account-a");
    expect(mocks.remove).toHaveBeenCalledTimes(2);
    expect(mocks.remove).toHaveBeenLastCalledWith(["account-a/old.png"]);
  });
  it("keeps the complete document and private logo reference when a logo fails", async () => {
    const data = createSeedData();
    data.merchants = [
      {
        id: "shop",
        name: "Loja",
        logo: "storage:account-a/missing.png",
        address: "Rua",
        contact: "",
        createdAt: 1,
      },
    ];
    mocks.download.mockResolvedValue({ data: null, error: new Error("Network") });
    const result = await unpackCloudData(data, "account-a");
    expect(result.draws).toEqual(data.draws);
    expect(result.merchants[0]?.logo).toBe("storage:account-a/missing.png");
    expect((await packCloudData(result, "account-a")).merchants[0]?.logo).toBe(
      "storage:account-a/missing.png",
    );
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it("retains draws, participants, winners, settings and merchants on migration", async () => {
    const data = createSeedData();
    const draw = data.draws[0];
    if (!draw) throw new Error("Draw missing");
    draw.winners = [{ id: "winner", name: "Ana Paula", at: 123 }];
    draw.removeWinner = true;
    draw.pendingRemoval = "Ana Paula";
    data.settings.recordMode = "camera";
    const logo = "data:image/png;base64,iVBORw0KGgo=";
    data.merchants = [
      { id: "shop", name: "Comércio", logo, address: "Rua", contact: "Contato", createdAt: 123 },
    ];
    draw.merchantId = "shop";
    mocks.upload.mockResolvedValue({ error: null });
    mocks.download.mockResolvedValue({
      data: new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" }),
      error: null,
    });
    const packed = await packCloudData(data, "account-a");
    expect(packed.merchants[0]?.logo).toMatch(/^storage:/);
    expect(await unpackCloudData(packed, "account-a")).toEqual(data);
  });
  it("never accepts a concurrent write conflict as saved", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error("Conflict") });
    await expect(writeCloudData(createSeedData(), 4, "account-a")).rejects.toThrow("Conflict");
    expect(mocks.rpc.mock.calls[0]?.[1].expected_revision).toBe(4);
  });
  it("backs up a logo as image data rather than an expiring private URL", async () => {
    const data = createSeedData();
    data.merchants = [
      {
        id: "shop",
        name: "Loja",
        logo: "storage:logo.png",
        address: "",
        contact: "",
        createdAt: 1,
      },
    ];
    mocks.download.mockResolvedValue({
      data: new Blob(["image"], { type: "image/png" }),
      error: null,
    });
    const result = await unpackCloudData(data, "account-a");
    expect(result.merchants[0]?.logo).toBe("data:image/png;base64,aW1hZ2U=");
  });
  it("uploads identical logos separately for different accounts", async () => {
    const data = createSeedData();
    data.merchants = [
      {
        id: "shop",
        name: "Loja",
        logo: "data:image/png;base64,aW1hZ2U=",
        address: "",
        contact: "",
        createdAt: 1,
      },
    ];
    mocks.upload.mockResolvedValue({ error: null });
    await packCloudData(data, "account-a");
    await packCloudData(data, "account-b");
    expect(mocks.upload).toHaveBeenCalledTimes(2);
    expect(mocks.upload.mock.calls[0]?.[0]).toMatch(/^account-a\//);
    expect(mocks.upload.mock.calls[1]?.[0]).toMatch(/^account-b\//);
  });
});

it("só aceita o prazo e as datas confirmados pelo servidor",async()=>{
 const {issueVoucher}=await import("./voucher")
 const v=issueVoucher({winnerId:"w",name:"Nome",prize:"Suco",shop:"Loja",address:""},1,1)
 const data={...createSeedData(),vouchers:[v]}
 const operation={kind:"issue" as const,drawId:data.currentDrawId,voucher:v}
 const confirmed={...v,issued:1780000000000,until:"2026-06-04"}
 mocks.rpc.mockResolvedValueOnce({data:{revision:2,voucherDays:7,vouchers:[confirmed]},error:null})
 await writeCloudData(data,1,"a",operation)
 expect(data.vouchers).toEqual([confirmed])
 expect(mocks.rpc.mock.calls[0]?.[0]).toBe("roleta_save_v2")
 expect(mocks.rpc.mock.calls[0]?.[1].new_payload.vouchers).toBeUndefined()
 mocks.rpc.mockResolvedValueOnce({data:{revision:3,voucherDays:7,vouchers:[confirmed]},error:null})
 await expect(writeCloudData(data,2,"a",{kind:"close",code:v.code,action:"Utilizado"})).rejects.toThrow("Unconfirmed")
})
