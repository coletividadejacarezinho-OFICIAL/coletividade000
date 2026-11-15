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
  const { error } = await supabase
    .from("roleta_videos")
    .insert({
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
}
export async function finishVideo(id: string): Promise<void> {
  const { error } = await supabase.from("roleta_videos").update({ status: "ready" }).eq("id", id);
  if (error) throw error;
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
