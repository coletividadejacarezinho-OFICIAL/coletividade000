import { Upload } from "tus-js-client";
import { supabase } from "@/integrations/supabase/client";
import { VIDEO_BUCKET, type SavedVideo } from "./video-library";
export async function uploadVideo(
  video: SavedVideo,
  blob: Blob,
  onProgress: (v: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session || session.user.id !== video.userId || signal.aborted)
    throw new Error("Account unavailable");
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  await new Promise<void>((resolve, reject) => {
    const upload = new Upload(blob, {
      endpoint: `${url}/storage/v1/upload/resumable`,
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 2000, 5000],
      removeFingerprintOnSuccess: true,
      headers: {
        authorization: `Bearer ${session.access_token}`,
        apikey: key,
        "x-upsert": "false",
      },
      metadata: {
        bucketName: VIDEO_BUCKET,
        objectName: video.storagePath,
        contentType: video.mimeType,
        cacheControl: "0",
      },
      fingerprint: async () => `roleta-video-${video.userId}-${video.id}`,
      onProgress: (sent, total) => onProgress(total ? Math.round((sent / total) * 100) : 0),
      onError: (error) => {
        signal.removeEventListener("abort", abort);
        reject(error);
      },
      onSuccess: () => {
        signal.removeEventListener("abort", abort);
        resolve();
      },
    });
    const abort = () => {
      signal.removeEventListener("abort", abort);
      void upload.abort().catch(() => undefined);
      reject(new Error("Upload paused"));
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
      return;
    }
    void upload
      .findPreviousUploads()
      .then((previous) => {
        if (signal.aborted) return;
        if (previous[0]) upload.resumeFromPreviousUpload(previous[0]);
        upload.start();
      })
      .catch((error) => {
        signal.removeEventListener("abort", abort);
        reject(error);
      });
  });
}
