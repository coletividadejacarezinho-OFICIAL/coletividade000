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
    mocks.queue = [...mocks.queue.filter(row => row.video.id !== v.video.id), v];
  },
  removeUploadedVideo: async (id: string) => { mocks.queue = mocks.queue.filter(v => v.video.id !== id); },
  removeQueuedVideo: async (id: string) => {
    mocks.queue = mocks.queue.filter((v) => v.video.id !== id);
  },
}));
import { VideoProvider, useVideos } from "@/lib/video-store";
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
  await act(async () => store?.enqueue(video, new Blob(["video"])));
  expect(mocks.queue).toHaveLength(1);
  expect(mocks.upload).not.toHaveBeenCalled();
  mocks.download.mockRejectedValueOnce(new Error("Missing")).mockResolvedValue(new Blob(["video"]));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  await act(async () => window.dispatchEvent(new Event("online")));
  await screen.findByText("saved");
  expect(mocks.upload).toHaveBeenCalledOnce();
  expect(mocks.queue).toHaveLength(0);
});
it("retains the pending video after a failed upload", async () => {
  render(
    <VideoProvider>
      <Probe />
    </VideoProvider>,
  );
  await act(async () => store?.enqueue(video, new Blob(["video"])));
  mocks.upload.mockRejectedValue(new Error("Network"));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  await act(async () => window.dispatchEvent(new Event("online")));
  await waitFor(() => expect(mocks.upload).toHaveBeenCalled());
  expect(mocks.queue).toHaveLength(1);
  await waitFor(() => expect(store?.statuses["v"]?.state).toBe("failed"));
});

it("retains the local queue when the remote file differs", async () => {
  render(<VideoProvider><Probe /></VideoProvider>);
  await act(async () => store?.enqueue(video, new Blob(["video"])));
  mocks.download.mockResolvedValue(new Blob(["wrong"]));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  await act(async () => window.dispatchEvent(new Event("online")));
  await screen.findByText("failed");
  expect(mocks.queue).toHaveLength(1);
  expect(mocks.finish).not.toHaveBeenCalled();
  expect(mocks.upload).not.toHaveBeenCalled();
});
