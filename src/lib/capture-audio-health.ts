// A non-running audio graph or ended source is a capture failure, not silence.
export async function ensureAudioRunning(context: AudioContext, timeoutMs = 1500): Promise<void> {
  if (context.state === "running") return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      context.resume(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("audio-start-timeout")), timeoutMs);
      }),
    ]);
    if (context.state !== ("running" as AudioContextState)) throw new Error("audio-not-running");
  } finally {
    clearTimeout(timer);
  }
}

export function assertAudioSourcesLive(tracks: readonly MediaStreamTrack[]): void {
  if (tracks.some((track) => track.readyState === "ended")) throw new Error("audio-source-ended");
}

export function watchCaptureAudio(
  context: AudioContext | null,
  tracks: readonly MediaStreamTrack[],
  onFault: () => void,
): () => void {
  const sources = [...new Set(tracks)];
  let active = true;
  const release = () => {
    if (!active) return;
    active = false;
    context?.removeEventListener("statechange", onState);
    for (const track of sources) track.removeEventListener("ended", fail);
  };
  const fail = () => {
    if (!active) return;
    release();
    onFault();
  };
  const onState = () => {
    if (context?.state !== "running") fail();
  };
  context?.addEventListener("statechange", onState);
  for (const track of sources) track.addEventListener("ended", fail);
  return release;
}
