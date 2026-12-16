import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useImperativeHandle, useState, type Ref } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSeedData, type Draw } from "@/lib/roleta";
import type { WheelHandle } from "@/components/roleta/Wheel";

const mocks = vi.hoisted(() => ({ save: vi.fn(), spin: vi.fn(), finish: vi.fn() }));
vi.mock("@/lib/account", () => ({ useAccount: () => ({ userId: "test" }) }));
vi.mock("@/lib/video-store", () => ({ useVideos: () => ({ enqueue: vi.fn() }) }));
vi.mock("@/lib/recorder", () => ({ canRecord: () => false, startStageRecording: vi.fn() }));
vi.mock("@/lib/camera", () => ({ openCamera: vi.fn(), stopStream: vi.fn() }));
vi.mock("@/lib/sound", () => ({ unlockAudio: vi.fn(), vibrate: vi.fn() }));
vi.mock("@/components/roleta/confetti", () => ({ launchConfetti: vi.fn() }));
vi.mock("@/components/roleta/Wheel", () => ({
  Wheel: ({ ref }: { ref: Ref<WheelHandle> }) => {
    useImperativeHandle(ref, () => ({ spin: mocks.spin, finish: mocks.finish }));
    return null;
  },
}));
vi.mock("@/components/roleta/QuickPrizeSheet", () => ({ QuickPrizeSheet: () => null }));
vi.mock("@/components/roleta/CameraBubble", () => ({ CameraBubble: () => null }));
vi.mock("@/components/roleta/VideoReadySheet", () => ({ VideoReadySheet: () => null }));

let countdown = true;
let migrated = false;
vi.mock("@/lib/store", () => ({
  useStore: () => {
    const [data, setData] = useState(() => {
      const seed = createSeedData();
      if (migrated) { seed.vouchers = []; seed.voucherDays = 7; }
      seed.settings.sound = false;
      seed.settings.countdown = countdown;
      return seed;
    });
    const [spinning, setSpinning] = useState(false);
    return {
      data, current: data.draws[0], spinning, setSpinning, recording: false,
      setRecording: vi.fn(), canEdit: true, updateSettings: vi.fn(),
      updateDraw: async (id: string, patch: (draw: Draw) => Partial<Draw>, voucher?: unknown) => {
        const saved = await mocks.save(voucher);
        if (saved) setData((previous) => ({ ...previous, draws: previous.draws.map((draw) =>
          draw.id === id ? { ...draw, ...patch(draw) } : draw) }));
        return saved;
      },
    };
  },
}));
import { Route } from "@/routes/index";

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  migrated = false;
  countdown = true;
  mocks.save.mockResolvedValue(true);
  mocks.spin.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });
function open() {
  const Page = Route.options.component;
  if (!Page) throw new Error("Missing page");
  return render(<Page />);
}
const spinButton = () => screen.getByRole("button", { name: /GIRAR|GIRANDO/ });

it("cancels countdown without selecting a winner and releases GIRAR", async () => {
  open();
  fireEvent.click(spinButton());
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  await act(async () => fireEvent(window, new Event("pagehide")));
  await act(async () => vi.advanceTimersByTimeAsync(10000));
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.spin).not.toHaveBeenCalled();
  expect(spinButton()).toBeEnabled();
  fireEvent.click(spinButton());
  await act(async () => vi.advanceTimersByTimeAsync(3450));
  expect(mocks.save).toHaveBeenCalledOnce();
});
it("finishes an interrupted animation with the committed winner and unlocks GIRAR", async () => {
  countdown = false;
  let finish = () => {};
  mocks.spin.mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
  mocks.finish.mockImplementation(() => finish());
  open();
  await act(async () => fireEvent.click(spinButton()));
  expect(mocks.save).toHaveBeenCalledOnce();
  expect(spinButton()).toBeDisabled();
  await act(async () => fireEvent(window, new Event("pagehide")));
  expect(mocks.finish).toHaveBeenCalled();
  expect(spinButton()).toBeEnabled();
  expect(screen.getByText("GANHADOR(A)")).toBeTruthy();
});
it("unlocks on leaving celebration and never runs its stale timeout", async () => {
  countdown = false;
  open();
  await act(async () => fireEvent.click(spinButton()));
  expect(spinButton()).toBeDisabled();
  await act(async () => fireEvent(window, new Event("pagehide")));
  await act(async () => vi.advanceTimersByTimeAsync(10000));
  expect(spinButton()).toBeEnabled();
  expect(mocks.save).toHaveBeenCalledOnce();
});
it("cancels a countdown on screen unmount without any late save", async () => {
  const page = open();
  fireEvent.click(spinButton());
  page.unmount();
  await act(async () => vi.advanceTimersByTimeAsync(10000));
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.spin).not.toHaveBeenCalled();
});
it("cancels countdown when the phone hides the document", async () => {
  open();
  fireEvent.click(spinButton());
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
  await act(async () => fireEvent(document, new Event("visibilitychange")));
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  expect(spinButton()).toBeEnabled();
  await act(async () => vi.advanceTimersByTimeAsync(10000));
  expect(mocks.save).not.toHaveBeenCalled();
});
it("preserva o giro antigo sem solicitar um vale antes da migração", async () => {
  countdown = false;
  open();
  expect(screen.queryByText("Vales e prazos")).toBeNull();
  await act(async () => fireEvent.click(spinButton()));
  expect(mocks.save).toHaveBeenCalledWith(undefined);
  expect(mocks.spin).toHaveBeenCalledOnce();
});

it("mostra o painel e inclui o vale após a leitura dos campos da migração", async () => {
  migrated = true;
  countdown = false;
  open();
  expect(screen.getByText("Vales e prazos")).toBeTruthy();
  await act(async () => fireEvent.click(spinButton()));
  expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ prize: "Cortesia do dia" }));
  expect(mocks.spin).toHaveBeenCalledOnce();
});
