import { inspectWebmAudio, type AudioExpectation } from "./webm-audio-integrity";
import { inspectMp4Audio } from "./mp4-audio-integrity";
// Conservative checks: no network, database or sharing side effects.
export type Finalization = "normal" | "interrupted" | "unknown";
export type IntegrityStatus = "eligible" | "partial" | "invalid" | "unverified";
export interface Probe {
  observed: number | null;
  decoded: boolean;
}
export interface IntegrityInput extends Probe {
  expected: number | null;
  bytes: number;
  expectedBytes?: number | undefined;
  finalization: Finalization;
  structure: boolean | null;
}
export interface IntegrityResult {
  status: IntegrityStatus;
  reason: string;
  allowShare: boolean;
}
export function recordedFileName(
  fileName: string,
  interrupted: boolean,
  audio: AudioExpectation = "unknown",
): string {
  const kind = interrupted ? "recuperacao" : "gravacao";
  if (audio === "unknown") return `${kind}-v1-${fileName}`;
  return `${kind}-v2-${audio === "required" ? "audio" : "sem-audio"}-${fileName}`;
}
export function audioExpectationFromFileName(fileName: string): AudioExpectation {
  if (/^(gravacao|recuperacao)-v2-audio-/.test(fileName)) return "required";
  if (/^(gravacao|recuperacao)-v2-sem-audio-/.test(fileName)) return "not-required";
  return "unknown";
}
export function finalizationFromFileName(fileName: string): Finalization {
  if (fileName.startsWith("recuperacao-v1-") || /^recuperacao-v2-(audio|sem-audio)-/.test(fileName))
    return "interrupted";
  if (fileName.startsWith("gravacao-v1-") || /^gravacao-v2-(audio|sem-audio)-/.test(fileName))
    return "normal";
  return "unknown";
}
// A legacy name carries no stop or audio marker. Only attempt conversion
// for a stored original with a matching byte count. Require both tracks
// through the full timeline and verify the new MP4 before offering it.
export function exportAudioExpectation(
  fileName: string,
  interrupted: boolean | undefined,
  bytes: number,
  expectedBytes: number | undefined,
): AudioExpectation {
  const finalization = finalizationFromFileName(fileName);
  if (interrupted || finalization === "interrupted") throw Error("gravação interrompida");
  const audio = audioExpectationFromFileName(fileName);
  if (finalization === "normal" && audio !== "unknown") return audio;
  if (
    /^(?:gravacao-v1-)?sorteio-[a-z0-9-]+-\d{2}-\d{2}-\d{4}\.mp4$/.test(fileName) &&
    bytes > 0 &&
    bytes === expectedBytes
  )
    return "required";
  throw Error("não foi possível confirmar a origem do vídeo");
}
export function classifyVideo({
  expected,
  observed,
  bytes,
  expectedBytes,
  finalization,
  decoded,
  structure,
}: IntegrityInput): IntegrityResult {
  const result = (status: IntegrityStatus, reason: string): IntegrityResult => ({
    status,
    reason,
    allowShare: status === "eligible",
  });
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return result("invalid", "empty");
  if (expectedBytes !== undefined && bytes !== expectedBytes)
    return result("partial", "size-mismatch");
  if (structure === false) return result("invalid", "container-truncated-or-invalid");
  if (finalization === "interrupted") return result("partial", "interrupted");
  if (expected === null || !Number.isFinite(expected) || expected <= 0)
    return result("unverified", "expected-duration");
  if (observed === null || !Number.isFinite(observed) || observed <= 0 || decoded !== true)
    return result("unverified", "media-probe");
  const tolerance = Math.max(2, expected * 0.02);
  if (Math.abs(observed - expected) > tolerance) return result("partial", "duration-mismatch");
  if (structure !== true) return result("unverified", "container-unverified");
  if (finalization !== "normal") return result("unverified", "finalization-unknown");
  return result("eligible", "duration-and-frame-checks");
}

export function probeVideo(blob: Blob, timeoutMs = 10000): Promise<Probe> {
  return new Promise((resolve) => {
    if (!blob.size) {
      resolve({ observed: null, decoded: false });
      return;
    }
    const video = document.createElement("video");
    const url = URL.createObjectURL(blob);
    let done = false,
      seeking = false;
    const finish = (decoded: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      const observed =
        Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null;
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve({ observed, decoded });
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    video.muted = true;
    video.preload = "auto";
    video.playsInline = true;
    video.onerror = () => finish(false);
    video.onseeked = () => finish(video.readyState >= 2 && !video.error);
    video.onloadeddata = () => {
      if (seeking || done) return;
      const d = video.duration;
      if (!video.videoWidth || !video.videoHeight) {
        finish(false);
        return;
      }
      if ((!Number.isFinite(d) || d <= 0) && blob.type !== "video/webm") {
        finish(false);
        return;
      }
      seeking = true;
      try {
        video.currentTime =
          Number.isFinite(d) && d > 0 ? Math.max(d - Math.min(0.1, d / 2), 0) : 1e10;
      } catch {
        finish(false);
      }
    };
    video.src = url;
  });
}

// Conservative top-level container bounds check, not full decoding or sample-table validation.
export async function checkContainer(blob: Blob): Promise<boolean | null> {
  const read = async (at: number, n: number) =>
    new Uint8Array(await blob.slice(at, at + n).arrayBuffer());
  if (blob.type === "video/mp4") {
    let at = 0,
      ftyp = false,
      moov = false,
      mdat = false;
    for (let i = 0; at < blob.size && i < 100000; i++) {
      const b = await read(at, 16);
      if (b.length < 8) return false;
      const d = new DataView(b.buffer);
      let size = d.getUint32(0),
        header = 8;
      const type = String.fromCharCode(...b.slice(4, 8));
      if (size === 0) return null;
      if (size === 1) {
        if (b.length < 16) return false;
        const large = d.getBigUint64(8);
        if (large > BigInt(Number.MAX_SAFE_INTEGER)) return false;
        size = Number(large);
        header = 16;
      }
      if (size < header || size > blob.size - at) return false;
      ftyp ||= type === "ftyp";
      moov ||= type === "moov";
      mdat ||= type === "mdat";
      at += size;
    }
    return at === blob.size && ftyp && moov && mdat ? true : null;
  }
  if (blob.type === "video/webm") {
    // Read EBML header and Segment size; unknown-length Segment is legal but not verified here.
    const element = async (at: number) => {
      const b = await read(at, 12);
      const length = (x: number) => {
        for (let i = 1; i <= 8; i++) if (x & (1 << (8 - i))) return i;
        return 0;
      };
      const idLen = length(b[0] ?? 0);
      if (!idLen || idLen > 4 || b.length <= idLen) return null;
      const sizeLen = length(b[idLen] ?? 0);
      if (!sizeLen || b.length < idLen + sizeLen) return null;
      let id = 0;
      for (let i = 0; i < idLen; i++) id = id * 256 + (b[i] ?? 0);
      let size = BigInt((b[idLen] ?? 0) & ((1 << (8 - sizeLen)) - 1));
      for (let i = 1; i < sizeLen; i++) size = size * 256n + BigInt(b[idLen + i] ?? 0);
      const unknown = size === (1n << BigInt(7 * sizeLen)) - 1n;
      return { id, size, unknown, header: idLen + sizeLen };
    };
    const h = await element(0);
    if (!h || h.id !== 0x1a45dfa3 || h.unknown || h.size > BigInt(blob.size - h.header))
      return false;
    const at = h.header + Number(h.size);
    const seg = await element(at);
    if (!seg || seg.id !== 0x18538067) return false;
    if (seg.unknown) {
      // Streaming WebM: unknown Segment/Cluster lengths are legal. Verify every
      // encountered element boundary; unsupported layouts stay unverified.
      const top = new Set([
        0x114d9b74, 0x1549a966, 0x1654ae6b, 0x1f43b675, 0x1c53bb6b, 0x1254c367, 0x1941a469,
        0x1043a770,
      ]);
      const cluster = new Set([0xe7, 0xa3, 0xa0, 0xa7, 0xab, 0x5854, 0xbf, 0xec]);
      let pos = at + seg.header,
        inCluster = false,
        hasInfo = false,
        hasTracks = false,
        blocks = 0;
      for (let i = 0; pos < blob.size && i < 100000; i++) {
        const child = await element(pos);
        if (!child || child.header > blob.size - pos) return false;
        if (top.has(child.id)) inCluster = false;
        if (child.unknown) {
          if (child.id !== 0x1f43b675) return null;
          inCluster = true;
          pos += child.header;
          continue;
        }
        if (child.size > BigInt(blob.size - pos - child.header)) return false;
        if (inCluster && !cluster.has(child.id)) return null;
        if (!inCluster && !top.has(child.id) && child.id !== 0xec && child.id !== 0xbf) return null;
        hasInfo ||= child.id === 0x1549a966;
        hasTracks ||= child.id === 0x1654ae6b;
        if (inCluster && (child.id === 0xa3 || child.id === 0xa0)) blocks++;
        // Finite clusters also need inner bounds checked when streaming.
        if (child.id === 0x1f43b675) return null;
        pos += child.header + Number(child.size);
      }
      return pos === blob.size && hasInfo && hasTracks && blocks > 0 ? true : null;
    }
    if (seg.size > BigInt(blob.size - at - seg.header)) return false;
    return seg.size === BigInt(blob.size - at - seg.header) ? true : null;
  }
  return null;
}

export async function inspectVideo(
  blob: Blob,
  expected: number | null,
  expectedBytes: number | undefined,
  finalization: Finalization,
  audio: AudioExpectation = "unknown",
): Promise<Probe & IntegrityResult> {
  try {
    const [probe, structure] = await Promise.all([probeVideo(blob), checkContainer(blob)]);
    const visual = classifyVideo({
      ...probe,
      structure,
      bytes: blob.size,
      expected,
      expectedBytes,
      finalization,
    });
    if (!visual.allowShare || probe.observed === null) return { ...probe, ...visual };
    const format = blob.type.split(";")[0];
    const inspect =
      format === "video/webm" ? inspectWebmAudio : format === "video/mp4" ? inspectMp4Audio : null;
    if (!inspect || audio === "unknown")
      return {
        ...probe,
        status: "unverified",
        reason: "audio-expectation-or-format",
        allowShare: false,
      };
    const track = await inspect(blob, audio, probe.observed);
    if (
      track.status === "verified" ||
      (audio === "not-required" && track.status === "not-required")
    ) {
      return { ...probe, ...visual, reason: "duration-frame-and-audio-checks" };
    }
    return {
      ...probe,
      status:
        track.status === "missing" || track.status === "discontinuous" ? "partial" : "unverified",
      reason: `audio-${track.status}`,
      allowShare: false,
    };
  } catch {
    return {
      observed: null,
      decoded: false,
      status: "unverified",
      reason: "inspection-failed",
      allowShare: false,
    };
  }
}
