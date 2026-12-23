// A normal stop waits for recorder completion; interruptions release capture immediately.
import { createStageCompositor } from "@/components/roleta/stageCompositor";
import { getAudioGraph } from "./sound";
import { pickMimeType } from "./video";
import {
  ensureAudioRunning,
  assertAudioSourcesLive,
  watchCaptureAudio,
} from "./capture-audio-health";

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
const FPS = 30;
const DRAW_FAILURE_LIMIT_MS = 1000;
export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  interrupted?: boolean;
  expectedDuration: number;
  expectedAudio: "required" | "not-required";
}
export interface StageRecording {
  micDenied: boolean;
  done: Promise<RecordingResult>;
  stop: (interrupted?: boolean) => Promise<RecordingResult>;
  cancel: () => void;
}
type WakeLockSentinelLike = { release: () => Promise<void> };
export function canRecord(): boolean {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return false;
  return (
    typeof document.createElement("canvas").captureStream === "function" &&
    pickMimeType((m) => MediaRecorder.isTypeSupported(m)) !== null
  );
}
async function requestWakeLock(): Promise<WakeLockSentinelLike | null> {
  try {
    return (
      (await (
        navigator as Navigator & {
          wakeLock?: { request: (t: "screen") => Promise<WakeLockSentinelLike> };
        }
      ).wakeLock?.request("screen")) ?? null
    );
  } catch {
    return null;
  }
}
async function getMic(): Promise<MediaStream | null> {
  try {
    return (
      (await navigator.mediaDevices?.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      })) ?? null
    );
  } catch {
    return null;
  }
}
export async function startStageRecording(opts: {
  stage: HTMLElement;
  confetti: HTMLCanvasElement | null;
  signal?: AbortSignal;
  onInterrupted?: () => void;
}): Promise<StageRecording> {
  let mic: MediaStream | null = null;
  let videoStream: MediaStream | null = null;
  let stream: MediaStream | null = null;
  let holder: HTMLCanvasElement | null = null;
  let recDest: MediaStreamAudioDestinationNode | null = null;
  let micSource: MediaStreamAudioSourceNode | null = null;
  let graph: ReturnType<typeof getAudioGraph> = null;
  let wake: WakeLockSentinelLike | null = null;
  let raf = 0;
  let cleaned = false;
  let releaseAudioWatch = () => {};
  let abort = () => {};
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    releaseAudioWatch();
    cancelAnimationFrame(raf);
    opts.signal?.removeEventListener("abort", onAbort);
    void wake?.release().catch(() => undefined);
    for (const s of [mic, videoStream, stream, recDest?.stream])
      s?.getTracks().forEach((t) => t.stop());
    try {
      micSource?.disconnect();
    } catch {
      /* disconnected */
    }
    try {
      if (graph && recDest) graph.out.disconnect(recDest);
    } catch {
      /* disconnected */
    }
    holder?.remove();
  };
  const onAbort = () => abort();
  const check = () => {
    if (opts.signal?.aborted || document.visibilityState === "hidden")
      throw new DOMException("Cancelled", "AbortError");
  };
  try {
    check();
    const mime = pickMimeType((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) throw new Error("unsupported");
    mic = await getMic();
    check();
    graph = getAudioGraph();
    if (graph) await ensureAudioRunning(graph.ctx);
    check();
    const comp = createStageCompositor({
      stage: opts.stage,
      confetti: opts.confetti,
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
    });
    holder = comp.canvas;
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText =
      "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
    document.body.appendChild(holder);
    if (!comp.draw()) throw new Error("stage-not-visible");
    videoStream = holder.captureStream(FPS);
    if (graph) {
      recDest = graph.ctx.createMediaStreamDestination();
      graph.out.connect(recDest);
      if (mic) {
        micSource = graph.ctx.createMediaStreamSource(mic);
        micSource.connect(recDest); // recording only: never speakers
      }
    }
    stream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...(recDest?.stream.getAudioTracks() ?? mic?.getAudioTracks() ?? []),
    ]);
    const monitoredAudio = [...(mic?.getAudioTracks() ?? []), ...stream.getAudioTracks()];
    assertAudioSourcesLive(monitoredAudio);
    if (graph && graph.ctx.state !== "running") throw new Error("audio-not-running");
    const expectedAudio = stream.getAudioTracks().length > 0 ? "required" : "not-required";
    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 2_500_000,
      audioBitsPerSecond: 96_000,
    });
    const chunks: Blob[] = [];
    let interrupted = false;
    let captureStartedAt = 0;
    let captureStoppedAt: number | null = null;
    const captureStopTime = () => {
      captureStoppedAt ??= performance.now();
    };
    let stopping = false;
    let settled = false;
    let fallback: ReturnType<typeof setTimeout> | undefined;
    let resolveResult: (r: RecordingResult) => void = () => {};
    let rejectResult: (e: Error) => void = () => {};
    const done = new Promise<RecordingResult>((resolve, reject) => {
      resolveResult = resolve;
      rejectResult = reject;
    });
    // A caller can attach its completion handler after start returns.
    void done.catch(() => undefined);
    const finish = () => {
      if (settled) return;
      settled = true;
      captureStopTime();
      clearTimeout(fallback);
      cleanup();
      const mimeType = recorder.mimeType || mime;
      const blob = new Blob(chunks, { type: mimeType.split(";")[0] ?? "video/webm" });
      if (blob.size)
        resolveResult({
          blob,
          mimeType,
          interrupted,
          expectedAudio,
          expectedDuration: Math.max(
            0,
            ((captureStoppedAt ?? performance.now()) - captureStartedAt) / 1000,
          ),
        });
      else rejectResult(new Error("empty"));
    };
    const markInterrupted = () => {
      if (interrupted) return;
      interrupted = true;
      opts.onInterrupted?.();
    };
    const stop = (early = false) => {
      if (settled) return done;
      captureStopTime();
      if (early) {
        markInterrupted();
        if (stopping) cleanup();
      }
      if (stopping) return done;
      stopping = true;
      // Normal stop waits for final dataavailable/onstop. Timeout is recovery only.
      fallback = setTimeout(() => {
        markInterrupted();
        finish();
      }, 10000);
      try {
        if (recorder.state !== "inactive") {
          try {
            recorder.requestData();
          } catch {
            /* stop still flushes final data */
          }
          recorder.stop();
        } else {
          markInterrupted();
        }
      } catch {
        markInterrupted();
      }
      if (interrupted) cleanup();
      return done;
    };
    recorder.ondataavailable = (e) => {
      if (!settled && e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      if (!stopping) markInterrupted();
      finish();
    };
    recorder.onerror = () => {
      void stop(true);
    };
    abort = () => {
      void stop(true);
    };
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    captureStartedAt = performance.now();
    recorder.start(1000);
    releaseAudioWatch = watchCaptureAudio(graph?.ctx ?? null, monitoredAudio, () => {
      void stop(true);
    });
    let last = 0;
    let drawFailedSince: number | undefined;
    const loop = (now: number) => {
      if (cleaned) return;
      if (now - last >= 1000 / FPS - 2) {
        last = now;
        let rendered = false;
        try {
          rendered = comp.draw();
        } catch {
          // A transient draw failure may recover on the next frame.
        }
        if (rendered) {
          drawFailedSince = undefined;
        } else {
          drawFailedSince ??= now;
          if (now - drawFailedSince >= DRAW_FAILURE_LIMIT_MS) {
            void stop(true);
            return;
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    void requestWakeLock().then((w) => {
      if (cleaned) void w?.release().catch(() => undefined);
      else wake = w;
    });
    return {
      micDenied: !mic,
      done,
      stop,
      cancel: () => {
        void stop(true);
      },
    };
  } catch (error) {
    cleanup();
    throw error;
  }
}
