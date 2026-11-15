import { openDB } from "idb";
import type { SavedVideo } from "./video-library";
export interface QueuedVideo {
  video: SavedVideo;
  blob: Blob;
  deleting?: boolean;
}
const db = () =>
  openDB("roleta-video-queue", 1, {
    upgrade(database) {
      database.createObjectStore("videos", { keyPath: "video.id" });
    },
  });
export async function putQueuedVideo(value: QueuedVideo): Promise<void> {
  const database = await db();
  await database.put("videos", value);
}
export async function listQueuedVideos(userId: string): Promise<QueuedVideo[]> {
  const database = await db();
  const rows: QueuedVideo[] = await database.getAll("videos");
  return rows.filter((r) => r.video.userId === userId);
}
export async function removeQueuedVideo(id: string): Promise<void> {
  const database = await db();
  await database.delete("videos", id);
}
