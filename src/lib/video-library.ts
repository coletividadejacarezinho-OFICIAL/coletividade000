export const VIDEO_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
export const VIDEO_BUCKET = "draw-videos";
export interface SavedVideo {
  id: string;
  userId: string;
  drawId: string;
  drawTitle: string;
  winnerName: string | null;
  prize: string;
  recordedAt: number;
  duration: number;
  size: number;
  mimeType: string;
  fileName: string;
  storagePath: string;
}
export function expiresAt(video: Pick<SavedVideo, "recordedAt">): number {
  return video.recordedAt + VIDEO_RETENTION_MS;
}
export function daysRemaining(video: Pick<SavedVideo, "recordedAt">, now = Date.now()): number {
  return Math.max(0, Math.ceil((expiresAt(video) - now) / 86400000));
}
export function recentVideos(videos: SavedVideo[], userId: string, now = Date.now()): SavedVideo[] {
  return videos
    .filter((v) => v.userId === userId && expiresAt(v) > now)
    .sort((a, b) => b.recordedAt - a.recordedAt);
}
export function videoSpace(bytes: number): string {
  return `${(bytes / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}
