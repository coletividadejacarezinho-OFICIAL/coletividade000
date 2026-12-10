import type { SavedVideo } from "./video-library";

export interface SyncSteps {
  guard: () => void;
  reserve: () => Promise<void>;
  readRemote: () => Promise<Blob>;
  upload: () => Promise<void>;
  finish: () => Promise<void>;
  removeLocal: () => Promise<void>;
}

// Compare actual bytes in bounded chunks, without allocating two full videos.
export async function sameVideoBytes(
  a: Blob,
  b: Blob,
  guard: () => void = () => {},
): Promise<boolean> {
  if (a.size !== b.size || a.size === 0) return false;
  const chunk = 1024 * 1024;
  for (let at = 0; at < a.size; at += chunk) {
    guard();
    const [x, y] = await Promise.all([
      a.slice(at, at + chunk).arrayBuffer(),
      b.slice(at, at + chunk).arrayBuffer(),
    ]);
    const left = new Uint8Array(x),
      right = new Uint8Array(y);
    if (left.length !== right.length || left.some((v, i) => v !== right[i])) return false;
  }
  guard();
  return true;
}

export async function syncVideo(video: SavedVideo, local: Blob, steps: SyncSteps): Promise<void> {
  const { guard, reserve, readRemote, upload, finish, removeLocal } = steps;
  guard();
  if (!local.size || video.size !== local.size || local.size > 524288000)
    throw new Error("Invalid local video size");
  await reserve();
  guard();
  // A previous upload might have completed before its response was lost.
  // On a failed read, upload with x-upsert=false, never overwrite an object.
  let remote: Blob | null = null;
  try {
    remote = await readRemote();
  } catch {
    /* attempt non-overwriting upload */
  }
  guard();
  if (!remote) {
    await upload();
    guard();
    remote = await readRemote();
    guard();
  }
  if (!(await sameVideoBytes(local, remote, guard))) throw new Error("Cloud video bytes differ");
  guard();
  await finish();
  guard();
  await removeLocal();
}
