import { expect, it } from "vitest";
import { daysRemaining, expiresAt, recentVideos, type SavedVideo } from "./video-library";
const date = Date.UTC(2026, 10, 15, 12);
const video: SavedVideo = {
  id: "v",
  userId: "a",
  drawId: "d",
  drawTitle: "Enigma",
  winnerName: "Ana",
  prize: "Pizza",
  recordedAt: date,
  duration: 12,
  size: 1000,
  mimeType: "video/mp4",
  fileName: "video.mp4",
  storagePath: "a/v.mp4",
};
it("expires exactly seven days after recording, not after upload", () => {
  expect(expiresAt(video)).toBe(Date.UTC(2026, 10, 22, 12));
  expect(daysRemaining(video, date)).toBe(7);
  expect(recentVideos([video], "a", date + 604800000)).toEqual([]);
});
it("shows only the current account's unexpired videos newest first", () => {
  const newer = { ...video, id: "new", recordedAt: date + 1000 };
  expect(
    recentVideos([video, { ...video, userId: "b" }, newer], "a", date + 2000).map((v) => v.id),
  ).toEqual(["new", "v"]);
});
