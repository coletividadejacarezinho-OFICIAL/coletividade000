import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { listQueuedVideos, putQueuedVideo, removeQueuedVideo } from "@/lib/video-queue";
import type { SavedVideo } from "@/lib/video-library";
const video: SavedVideo = {
  id: "q",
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
  storagePath: "a/q.mp4",
};
it("persists pending video data per account until confirmed or deleted", async () => {
  await putQueuedVideo({ video, blob: new Blob(["video"]) });
  expect((await listQueuedVideos("a"))[0]?.video.winnerName).toBe("Ana");
  expect(await listQueuedVideos("b")).toEqual([]);
  await removeQueuedVideo("q");
  expect(await listQueuedVideos("a")).toEqual([]);
});
