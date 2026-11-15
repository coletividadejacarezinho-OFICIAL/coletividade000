import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/lib/roleta";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  canRecord: vi.fn(),
  store: vi.fn(),
  updateSettings: vi.fn(),
}));

vi.mock("@/lib/store", () => ({ useStore: mocks.store }));
vi.mock("@/lib/account", () => ({ useAccount: () => ({ userId: "test" }) }));
vi.mock("@/lib/video-store", () => ({ useVideos: () => ({ enqueue: vi.fn() }) }));
vi.mock("@/lib/recorder", () => ({
  canRecord: mocks.canRecord,
  startStageRecording: mocks.start,
}));
vi.mock("@/components/roleta/Wheel", () => ({ Wheel: () => null }));
vi.mock("@/components/roleta/QuickPrizeSheet", () => ({ QuickPrizeSheet: () => null }));
vi.mock("@/components/roleta/VideoReadySheet", () => ({ VideoReadySheet: () => null }));

import { Route } from "@/routes/index";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.canRecord.mockReturnValue(false);
  const data = createSeedData();
  data.settings.recordMode = "camera";
  mocks.store.mockReturnValue({
    data,
    current: data.draws[0],
    spinning: false,
    recording: false,
    setSpinning: vi.fn(),
    setRecording: vi.fn(),
    updateDraw: vi.fn(),
    updateSettings: mocks.updateSettings,
  });
});
afterEach(cleanup);

function openPage() {
  const Page = Route.options.component;
  if (!Page) throw new Error("Missing Roleta page");
  render(<Page />);
}

describe("recording requires a fresh choice", () => {
  it("asks again after every cancel despite a remembered camera choice", () => {
    openPage();
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Gravar" }));
      expect(screen.getByRole("dialog")).toBeVisible();
      expect(mocks.start).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(mocks.start).not.toHaveBeenCalled();
    }
    expect(mocks.updateSettings).not.toHaveBeenCalled();
  });

  it("checks recording support only after the person chooses an option", () => {
    openPage();
    fireEvent.click(screen.getByRole("button", { name: "Gravar" }));
    expect(mocks.canRecord).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Só a voz/ }));
    expect(mocks.canRecord).toHaveBeenCalledOnce();
    expect(mocks.start).not.toHaveBeenCalled();
    expect(mocks.updateSettings).toHaveBeenCalledWith({ recordMode: "voice" });
  });
});
