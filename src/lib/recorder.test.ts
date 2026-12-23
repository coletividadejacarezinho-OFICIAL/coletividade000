import { beforeEach, afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ draw: vi.fn(), graph: vi.fn() }));
vi.mock("@/components/roleta/stageCompositor", () => ({
  createStageCompositor: () => ({ canvas: document.createElement("canvas"), draw: mocks.draw }),
}));
vi.mock("./sound", () => ({ getAudioGraph: mocks.graph }));
import { startStageRecording } from "./recorder";
class TestTrack extends EventTarget {
  stop = vi.fn();
  readyState: "live" | "ended" = "live";
  constructor(public kind: string) {
    super();
  }
  end() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}
class Stream {
  tracks = [new TestTrack("audio")];
  constructor(tracks?: Stream["tracks"]) {
    if (tracks) this.tracks = tracks;
  }
  getTracks() {
    return this.tracks;
  }
  getVideoTracks() {
    return this.tracks.filter((t) => t.kind === "video");
  }
  getAudioTracks() {
    return this.tracks.filter((t) => t.kind === "audio");
  }
}
class Recorder {
  static latest: Recorder;
  static fail = false;
  static isTypeSupported() {
    return true;
  }
  state = "inactive";
  mimeType = "video/webm";
  ondataavailable?: (e: { data: Blob }) => void;
  onstop?: () => void;
  onerror?: () => void;
  constructor() {
    Recorder.latest = this;
  }
  start() {
    if (Recorder.fail) throw Error("start failed");
    this.state = "recording";
  }
  requestData() {
    this.ondataavailable?.({ data: new Blob(["partial-video"]) });
  }
  stop() {
    this.state = "inactive";
    queueMicrotask(() => this.onstop?.());
  }
}
let mic: Stream;
let canvas: Stream;
let nextFrame: FrameRequestCallback;
beforeEach(() => {
  vi.clearAllMocks();
  Recorder.fail = false;
  mic = new Stream();
  canvas = new Stream([new TestTrack("video")]);
  vi.stubGlobal("MediaStream", Stream);
  vi.stubGlobal("MediaRecorder", Recorder);
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((callback: FrameRequestCallback) => {
      nextFrame = callback;
      return 1;
    }),
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue(mic) },
  });
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  Object.defineProperty(HTMLCanvasElement.prototype, "captureStream", {
    configurable: true,
    value: () => canvas,
  });
  mocks.graph.mockReturnValue(null);
  mocks.draw.mockReset().mockReturnValue(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});
const start = (extra = {}) =>
  startStageRecording({ stage: document.createElement("section"), confetti: null, ...extra });
it("Parar waits for completion before releasing capture tracks", async () => {
  const rec = await start();
  const result = rec.stop();
  expect(mic.tracks[0]?.stop).not.toHaveBeenCalled();
  await result;
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
  expect(canvas.tracks[0]?.stop).toHaveBeenCalled();
  expect((await result).blob.size).toBeGreaterThan(0);
  expect((await result).expectedAudio).toBe("required");
  expect(await rec.stop()).toBe(await result);
});
it("constructor/start failure leaves no microphone or canvas", async () => {
  Recorder.fail = true;
  await expect(start()).rejects.toThrow("start failed");
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
  expect(document.querySelector("canvas")).toBeNull();
});
it("a compositor failure during startup also releases microphone", async () => {
  mocks.draw.mockImplementation(() => {
    throw Error("canvas failed");
  });
  await expect(start()).rejects.toThrow("canvas failed");
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
});
it.each(["throws", "hidden"])(
  "preserves an interrupted recording when rendering persistently %s",
  async (failure) => {
    const interrupted = vi.fn();
    const rec = await start({ onInterrupted: interrupted });
    mocks.draw.mockImplementation(() => {
      if (failure === "throws") throw Error("cannot draw camera");
      return false;
    });
    nextFrame(100);
    nextFrame(1050);
    expect(interrupted).not.toHaveBeenCalled();
    nextFrame(1120);
    expect(interrupted).toHaveBeenCalledOnce();
    expect((await rec.done).interrupted).toBe(true);
    expect((await rec.done).blob.size).toBeGreaterThan(0);
    expect(canvas.tracks[0]?.stop).toHaveBeenCalled();
  },
);

it("continues recording if rendering recovers before the limit", async () => {
  const interrupted = vi.fn();
  const rec = await start({ onInterrupted: interrupted });
  mocks.draw.mockReturnValueOnce(false).mockReturnValueOnce(true).mockReturnValueOnce(false);
  nextFrame(100);
  nextFrame(850);
  nextFrame(1200);
  expect((await rec.stop()).interrupted).toBe(false);
  expect(interrupted).not.toHaveBeenCalled();
});
it("mid-recording error preserves the available video and notifies camera teardown immediately", async () => {
  const interrupted = vi.fn();
  const rec = await start({ onInterrupted: interrupted });
  Recorder.latest.onerror?.();
  expect(interrupted).toHaveBeenCalledOnce();
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
  expect((await rec.done).interrupted).toBe(true);
  expect((await rec.done).blob.size).toBeGreaterThan(0);
});
it("late microphone permission cannot start after background cancellation", async () => {
  let resolve: (s: Stream) => void = () => {};
  vi.mocked(navigator.mediaDevices.getUserMedia).mockReturnValue(
    new Promise((r) => {
      resolve = (s) => r(s as unknown as MediaStream);
    }),
  );
  const controller = new AbortController();
  const pending = start({ signal: controller.signal });
  controller.abort();
  resolve(mic);
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
  expect(document.querySelector("canvas")).toBeNull();
});
it("permission denial keeps the supported voice-free fallback", async () => {
  vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(
    new DOMException("denied", "NotAllowedError"),
  );
  const rec = await start();
  expect(rec.micDenied).toBe(true);
  await rec.stop();
  expect(canvas.tracks[0]?.stop).toHaveBeenCalled();
});
it("abort during capture stops immediately and yields an interrupted clip", async () => {
  const controller = new AbortController();
  const rec = await start({ signal: controller.signal });
  controller.abort();
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
  expect((await rec.done).interrupted).toBe(true);
});
it("unexpected native stop preserves collected chunks and closes camera", async () => {
  const interrupted = vi.fn();
  const rec = await start({ onInterrupted: interrupted });
  Recorder.latest.requestData();
  Recorder.latest.onstop?.();
  expect(interrupted).toHaveBeenCalledOnce();
  expect(mic.tracks[0]?.stop).toHaveBeenCalled();
  expect((await rec.done).interrupted).toBe(true);
});

it("records that no audio track was selected when microphone is unavailable", async () => {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: vi.fn().mockRejectedValue(new Error("denied")) },
  });
  const rec = await start();
  expect((await rec.stop()).expectedAudio).toBe("not-required");
});

it("unexpected microphone ending interrupts recording once and preserves the clip", async () => {
  const interrupted = vi.fn();
  const rec = await start({ onInterrupted: interrupted });
  mic.tracks[0]?.end();
  mic.tracks[0]?.end();
  expect((await rec.done).interrupted).toBe(true);
  expect(interrupted).toHaveBeenCalledOnce();
});
it("normal completion removes audio monitoring before source teardown", async () => {
  const interrupted = vi.fn();
  const rec = await start({ onInterrupted: interrupted });
  expect((await rec.stop()).interrupted).toBe(false);
  mic.tracks[0]?.end();
  expect(interrupted).not.toHaveBeenCalled();
});
