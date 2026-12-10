import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/lib/roleta";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  canRecord: vi.fn(),
  store: vi.fn(),
  updateSettings: vi.fn(),
  camera: vi.fn(),
  stopStream: vi.fn(),
  enqueue: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/store", () => ({ useStore: mocks.store }));
vi.mock("@/lib/account", () => ({ useAccount: () => ({ userId: "test" }) }));
vi.mock("@/lib/video-store", () => ({ useVideos: () => ({ enqueue: mocks.enqueue }) }));
vi.mock("@/lib/camera", () => ({ openCamera: mocks.camera, stopStream: mocks.stopStream }));
vi.mock("@/lib/sound", () => ({ unlockAudio: vi.fn() }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { error: mocks.error }) }));
vi.mock("@/lib/recorder", () => ({
  canRecord: mocks.canRecord,
  startStageRecording: mocks.start,
}));
vi.mock("@/components/roleta/Wheel", () => ({ Wheel: () => null }));
vi.mock("@/components/roleta/QuickPrizeSheet", () => ({ QuickPrizeSheet: () => null }));
vi.mock("@/components/roleta/CameraBubble", () => ({ CameraBubble: () => null }));
vi.mock("@/components/roleta/VideoReadySheet", () => ({
  VideoReadySheet: ({ video }: { video: { interrupted?: boolean } | null }) =>
    video ? <div data-testid="ready">{video.interrupted ? "partial" : "complete"}</div> : null,
}));

import { Route } from "@/routes/index";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.start.mockReset();
  mocks.camera.mockReset();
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

it("startup failure restores Gravar and releases the opened camera", async () => {
  mocks.canRecord.mockReturnValue(true);
  const camera = { getVideoTracks: () => [{ addEventListener: vi.fn() }] };
  mocks.camera.mockResolvedValue(camera);
  mocks.start.mockRejectedValue(new Error("failed"));
  openPage();
  fireEvent.click(screen.getByRole("button", { name: "Gravar" }));
  fireEvent.click(screen.getByRole("button", { name: /Voz e câmera/ }));
  await waitFor(() =>
    expect(mocks.error).toHaveBeenCalledWith(
      "Não deu para começar a gravar. Tente de novo.",
      expect.anything(),
    ),
  );
  expect(mocks.stopStream).toHaveBeenCalledWith(camera);
  expect(screen.getByRole("button", { name: "Gravar" })).toBeEnabled();
});

it("leaving while camera permission is pending never starts recording on return", async () => {
  mocks.canRecord.mockReturnValue(true);
  let grant: (value: object) => void = () => {};
  mocks.camera.mockReturnValue(
    new Promise((resolve) => {
      grant = resolve;
    }),
  );
  openPage();
  fireEvent.click(screen.getByRole("button", { name: "Gravar" }));
  fireEvent.click(screen.getByRole("button", { name: /Voz e câmera/ }));
  fireEvent(window, new Event("pagehide"));
  const camera = {};
  await act(async () => grant(camera));
  expect(mocks.start).not.toHaveBeenCalled();
  expect(mocks.stopStream).toHaveBeenCalledWith(camera);
});

it("backgrounding preserves and queues the partial video once and shows it on return", async () => {
  mocks.canRecord.mockReturnValue(true);
  let finish: (r: object) => void = () => {};
  const done = new Promise((resolve) => {
    finish = resolve;
  });
  const stop = vi.fn(() => {
    finish({
      blob: new Blob(["partial"]),
      mimeType: "video/webm",
      interrupted: true,
      expectedAudio: "required",
      expectedDuration: 1,
    });
    return done;
  });
  mocks.start.mockResolvedValue({ done, stop, cancel: vi.fn(), micDenied: false });
  openPage();
  fireEvent.click(screen.getByRole("button", { name: "Gravar" }));
  fireEvent.click(screen.getByRole("button", { name: /Só a voz/ }));
  await waitFor(() => expect(mocks.store().setRecording).toHaveBeenCalledWith(true));
  await act(async () => {
    fireEvent(window, new Event("pagehide"));
  });
  expect(stop).toHaveBeenCalledWith(true);
  expect(mocks.enqueue).toHaveBeenCalledOnce();
  expect(mocks.enqueue.mock.calls[0]?.[1].size).toBe(7);
  expect(screen.getByTestId("ready")).toHaveTextContent("partial");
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
