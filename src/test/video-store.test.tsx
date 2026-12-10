import { Blob as NodeBlob } from "node:buffer";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { QueuedVideo } from "@/lib/video-queue";
import type { SavedVideo } from "@/lib/video-library";
const mocks = vi.hoisted(() => ({
  queue: [] as QueuedVideo[],
  cloud: vi.fn(),
  reserve: vi.fn(),
  finish: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
}));
vi.mock("@/lib/account", () => ({
  useAccount: () => ({ userId: "a", online: true, verified: true }),
}));
vi.mock("@/lib/cloud-videos", () => ({
  listCloudVideos: mocks.cloud,
  reserveVideo: mocks.reserve,
  finishVideo: mocks.finish,
  deleteCloudVideo: vi.fn(),
  downloadCloudVideo: mocks.download,
}));
vi.mock("@/lib/video-upload", () => ({ uploadVideo: mocks.upload }));
vi.mock("@/lib/video-queue", () => ({
  listQueuedVideos: async () => mocks.queue,
  putQueuedVideo: async (v: QueuedVideo) => {
    mocks.queue = [...mocks.queue.filter((row) => row.video.id !== v.video.id), v];
  },
  removeUploadedVideo: async (id: string) => {
    mocks.queue = mocks.queue.filter((v) => v.video.id !== id);
  },
  removeQueuedVideo: async (id: string) => {
    mocks.queue = mocks.queue.filter((v) => v.video.id !== id);
  },
}));
import { VideoProvider, useVideos } from "@/lib/video-store";
import { sameVideoBytes } from "@/lib/video-sync";

// jsdom 20 lacks Blob.arrayBuffer(); use genuine byte-backed Node blobs in this suite.
// No mock of the production byte comparison, and no global Blob replacement.
const bytes = (value: string): Blob => new NodeBlob([value]) as unknown as Blob;
let store: ReturnType<typeof useVideos> | undefined;
function Probe() {
  store = useVideos();
  return <span>{store.statuses["v"]?.state}</span>;
}
const video: SavedVideo = {
  id: "v",
  userId: "a",
  drawId: "d",
  drawTitle: "Enigma",
  winnerName: "Ana",
  prize: "Pizza",
  recordedAt: Date.now(),
  duration: 12,
  size: 5,
  mimeType: "video/mp4",
  fileName: "video.mp4",
  storagePath: "a/v.mp4",
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.queue = [];
  mocks.cloud.mockResolvedValue([]);
  mocks.reserve.mockResolvedValue(undefined);
  mocks.finish.mockResolvedValue(undefined);
  mocks.download.mockRejectedValue(new Error("Missing"));
  mocks.upload.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
});
afterEach(cleanup);
it("keeps the offline blob and uploads automatically when internet returns", async () => {
  render(
    <VideoProvider>
      <Probe />
    </VideoProvider>,
  );
  await act(async () => store?.enqueue(video, bytes("video")));
  expect(mocks.queue).toHaveLength(1);
  expect(mocks.upload).not.toHaveBeenCalled();
  mocks.download.mockRejectedValueOnce(new Error("Missing")).mockResolvedValue(bytes("video"));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  await act(async () => window.dispatchEvent(new Event("online")));
  await screen.findByText("saved");
  expect(mocks.reserve).toHaveBeenCalledOnce();
  expect(mocks.download).toHaveBeenCalledTimes(2);
  expect(mocks.finish).toHaveBeenCalledOnce();
  expect(mocks.download.mock.invocationCallOrder[1]).toBeLessThan(
    mocks.finish.mock.invocationCallOrder[0] ?? 0,
  );
  expect(mocks.upload).toHaveBeenCalledOnce();
  expect(mocks.queue).toHaveLength(0);
});
it("retains the pending video after a failed upload", async () => {
  render(
    <VideoProvider>
      <Probe />
    </VideoProvider>,
  );
  await act(async () => store?.enqueue(video, bytes("video")));
  mocks.upload.mockRejectedValue(new Error("Network"));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  await act(async () => window.dispatchEvent(new Event("online")));
  await waitFor(() => expect(mocks.upload).toHaveBeenCalled());
  expect(mocks.queue).toHaveLength(1);
  await waitFor(() => expect(store?.statuses["v"]?.state).toBe("failed"));
});

it("retains the local queue when the remote file differs", async () => {
  render(
    <VideoProvider>
      <Probe />
    </VideoProvider>,
  );
  await act(async () => store?.enqueue(video, bytes("video")));
  mocks.download.mockResolvedValue(bytes("wrong"));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  await act(async () => window.dispatchEvent(new Event("online")));
  await screen.findByText("failed");
  expect(mocks.queue).toHaveLength(1);
  expect(mocks.finish).not.toHaveBeenCalled();
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("compares genuine bytes, not just the size of a video", async () => {
  expect(await sameVideoBytes(bytes("video"), bytes("video"))).toBe(true);
  expect(await sameVideoBytes(bytes("video"), bytes("wrong"))).toBe(false);
  expect(await sameVideoBytes(bytes(""), bytes(""))).toBe(false);
});
