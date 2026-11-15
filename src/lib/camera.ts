// Camera for "Voz e câmera" recordings. The picture is only shown in the stage bubble;
// the video compositor copies it from there, so the recorder itself stays unchanged.

export type Facing = "user" | "environment";

/** Opens the front ("user") or back camera; null when not allowed or not available. */
export async function openCamera(facing: Facing): Promise<MediaStream | null> {
  try {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facing },
        width: { ideal: 640 },
        height: { ideal: 640 },
        frameRate: { ideal: 30 },
      },
    });
  } catch {
    return null;
  }
}

export function stopStream(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((t) => t.stop());
}
