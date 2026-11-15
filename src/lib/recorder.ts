// Records the roulette stage (canvas compositor) + microphone + app sounds into one video.
// The microphone is routed only into the recording, never to the speaker, to avoid echo.

import { createStageCompositor } from "@/components/roleta/stageCompositor";
import { getAudioGraph } from "./sound";
import { pickMimeType } from "./video";

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
const FPS = 30;

export interface RecordingResult {
  blob: Blob;
  mimeType: string;
}

export interface StageRecording {
  micDenied: boolean;
  stop: () => Promise<RecordingResult>;
  cancel: () => void;
}

type WakeLockSentinelLike = { release: () => Promise<void> };

export function canRecord(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof MediaRecorder === "undefined") return false;
  const c = document.createElement("canvas");
  if (typeof c.captureStream !== "function") return false;
  return pickMimeType((m) => MediaRecorder.isTypeSupported(m)) !== null;
}

async function requestWakeLock(): Promise<WakeLockSentinelLike | null> {
  try {
    const wl = (
      navigator as Navigator & {
        wakeLock?: { request: (t: "screen") => Promise<WakeLockSentinelLike> };
      }
    ).wakeLock;
    return wl ? await wl.request("screen") : null;
  } catch {
    return null;
  }
}

async function getMic(): Promise<MediaStream | null> {
  try {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
  } catch {
    return null;
  }
}

export async function startStageRecording(opts: {
  stage: HTMLElement;
  confetti: HTMLCanvasElement | null;
}): Promise<StageRecording> {
  const mime = pickMimeType((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) throw new Error("unsupported");

  const mic = await getMic();
  const graph = getAudioGraph();

  // video: redraw the stage ~30 times per second into a hidden 1080x1920 canvas
  const comp = createStageCompositor({
    stage: opts.stage,
    confetti: opts.confetti,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
  });
  const holder = comp.canvas;
  holder.setAttribute("aria-hidden", "true");
  holder.style.cssText =
    "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
  document.body.appendChild(holder);
  comp.draw();
  const videoStream = holder.captureStream(FPS);

  // audio: app sounds + mic mixed into a recording-only destination
  let recDest: MediaStreamAudioDestinationNode | null = null;
  let micSource: MediaStreamAudioSourceNode | null = null;
  if (graph) {
    recDest = graph.ctx.createMediaStreamDestination();
    graph.out.connect(recDest);
    if (mic) {
      micSource = graph.ctx.createMediaStreamSource(mic);
      micSource.connect(recDest); // not connected to ctx.destination → no echo
    }
  }
  const tracks = [...videoStream.getVideoTracks()];
  if (recDest) tracks.push(...recDest.stream.getAudioTracks());
  else if (mic) tracks.push(...mic.getAudioTracks());
  const stream = new MediaStream(tracks);

  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 8_000_000,
    audioBitsPerSecond: 128_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    if (now - last >= 1000 / FPS - 2) {
      last = now;
      try {
        comp.draw();
      } catch {
        // keep recording even if one frame fails
      }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  let wake = await requestWakeLock();
  const onVisible = () => {
    if (document.visibilityState === "visible" && !wake) {
      void requestWakeLock().then((w) => (wake = w));
    }
  };
  document.addEventListener("visibilitychange", onVisible);

  const cleanup = () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisible);
    void wake?.release().catch(() => undefined);
    wake = null;
    videoStream.getTracks().forEach((t) => t.stop());
    mic?.getTracks().forEach((t) => t.stop());
    try {
      micSource?.disconnect();
      if (graph && recDest) graph.out.disconnect(recDest);
    } catch {
      // already disconnected
    }
    holder.remove();
  };

  recorder.start(1000);

  return {
    micDenied: !mic,
    stop: () =>
      new Promise<RecordingResult>((resolve, reject) => {
        const type = (recorder.mimeType || mime).split(";")[0] ?? "video/mp4";
        recorder.onstop = () => {
          cleanup();
          const blob = new Blob(chunks, { type });
          if (blob.size === 0) reject(new Error("empty"));
          else resolve({ blob, mimeType: recorder.mimeType || mime });
        };
        recorder.onerror = () => {
          cleanup();
          reject(new Error("recorder error"));
        };
        try {
          if (recorder.state !== "inactive") {
            recorder.requestData();
            recorder.stop();
          } else {
            cleanup();
            reject(new Error("inactive"));
          }
        } catch (e) {
          cleanup();
          reject(e instanceof Error ? e : new Error("stop failed"));
        }
      }),
    cancel: () => {
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        // ignore
      }
      cleanup();
    },
  };
}
