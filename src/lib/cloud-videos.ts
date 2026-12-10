import { supabase } from "@/integrations/supabase/client";
import { VIDEO_BUCKET, type SavedVideo } from "./video-library";
export async function listCloudVideos(userId: string): Promise<SavedVideo[]> {
  const { data, error } = await supabase
    .from("roleta_videos")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "ready")
    .is("deleted_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("recorded_at", { ascending: false });
  if (error) throw error;
  return data.map((v) => ({
    id: v.id,
    userId: v.user_id,
    drawId: v.draw_id,
    drawTitle: v.draw_title,
    winnerName: v.winner_name,
    prize: v.prize,
    recordedAt: Date.parse(v.recorded_at),
    duration: v.duration_seconds,
    size: v.size_bytes,
    mimeType: v.mime_type,
    fileName: v.file_name,
    storagePath: v.storage_path,
  }));
}
export async function reserveVideo(video: SavedVideo): Promise<void> {
  const { error } = await supabase.from("roleta_videos").insert({
    id: video.id,
    user_id: video.userId,
    draw_id: video.drawId,
    draw_title: video.drawTitle,
    winner_name: video.winnerName,
    prize: video.prize,
    recorded_at: new Date(video.recordedAt).toISOString(),
    expires_at: new Date(video.recordedAt + 604800000).toISOString(),
    duration_seconds: video.duration,
    size_bytes: video.size,
    mime_type: video.mimeType,
    file_name: video.fileName,
    storage_path: video.storagePath,
  });
  if (error && error.code !== "23505") throw error;
  if (error?.code === "23505") {
    const { data: existing, error: readError } = await supabase
      .from("roleta_videos")
      .select("*")
      .eq("id", video.id)
      .eq("user_id", video.userId)
      .is("deleted_at", null)
      .maybeSingle();
    if (readError) throw readError;
    if (
      !existing ||
      existing.storage_path !== video.storagePath ||
      existing.size_bytes !== video.size ||
      existing.mime_type !== video.mimeType ||
      existing.file_name !== video.fileName ||
      existing.draw_id !== video.drawId ||
      existing.draw_title !== video.drawTitle ||
      existing.winner_name !== video.winnerName ||
      existing.prize !== video.prize ||
      Date.parse(existing.recorded_at) !== video.recordedAt ||
      existing.duration_seconds !== video.duration ||
      Date.parse(existing.expires_at) <= Date.now()
    )
      throw new Error("Conflicting video reservation");
  }
}
export async function finishVideo(id: string, userId: string): Promise<void> {
  const { data, error } = await supabase
    .from("roleta_videos")
    .update({ status: "ready" })
    .eq("id", id)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .gt("expires_at", new Date().toISOString())
    .select("id,user_id,status")
    .maybeSingle();
  if (error) throw error;
  if (!data || data.id !== id || data.user_id !== userId || data.status !== "ready")
    throw new Error("Cloud confirmation missing");
}
export async function deleteCloudVideo(video: SavedVideo): Promise<void> {
  const { error } = await supabase
    .from("roleta_videos")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", video.id);
  if (error) throw error;
  const { error: storageError } = await supabase.storage
    .from(VIDEO_BUCKET)
    .remove([video.storagePath]);
  if (storageError) throw storageError;
}
export async function downloadCloudVideo(video: SavedVideo): Promise<Blob> {
  const { data, error } = await supabase.storage.from(VIDEO_BUCKET).download(video.storagePath);
  if (error) throw error;
  return data;
}
