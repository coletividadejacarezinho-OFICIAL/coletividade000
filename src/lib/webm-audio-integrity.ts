// Experimental packet-level WebM/Opus checker. Does not decode speech or test MP4.
export type AudioExpectation = "required" | "not-required" | "unknown";
export type AudioStatus = "verified" | "missing" | "discontinuous" | "unverified" | "not-required";
export interface AudioInspection {
  status: AudioStatus;
  reason: string;
  packets: number;
  firstMs: number | null;
  endMs: number | null;
  maxGapMs: number;
  repeatedTimestamps: number;
}
const GAP_MS = 250; // proposal fixed before lab: tolerate scheduler jitter, not multi-second holes
const EDGE_MS = 500;
const WINDOW = 65536;
const MAX_ELEMENTS = 250000;
const TOP = new Set([
  0x114d9b74, 0x1549a966, 0x1654ae6b, 0x1f43b675, 0x1c53bb6b, 0x1254c367, 0x1941a469, 0x1043a770,
]);
interface Element {
  id: number;
  data: number;
  end: number;
  unknown: boolean;
}
class Reader {
  private window = new Uint8Array(0);
  private from = 0;
  private count = 0;
  constructor(private blob: Blob) {}
  async read(at: number, length: number): Promise<Uint8Array> {
    if (!Number.isSafeInteger(at) || at < 0 || length < 1 || at + length > this.blob.size)
      throw Error("bounds");
    if (at < this.from || at + length > this.from + this.window.length) {
      this.from = at;
      this.window = new Uint8Array(
        await this.blob
          .slice(at, Math.min(this.blob.size, at + Math.max(WINDOW, length)))
          .arrayBuffer(),
      );
    }
    return this.window.subarray(at - this.from, at - this.from + length);
  }
  async element(at: number, end: number): Promise<Element> {
    if (++this.count > MAX_ELEMENTS || at >= end) throw Error("element-limit");
    const b = await this.read(at, Math.min(12, end - at));
    const width = (v: number) => {
      for (let i = 1; i <= 8; i++) if (v & (1 << (8 - i))) return i;
      return 0;
    };
    const idLen = width(b[0] ?? 0);
    if (!idLen || idLen > 4 || idLen >= b.length) throw Error("id");
    const sizeLen = width(b[idLen] ?? 0);
    if (!sizeLen || idLen + sizeLen > b.length) throw Error("size");
    let id = 0;
    for (let i = 0; i < idLen; i++) id = id * 256 + (b[i] ?? 0);
    let size = BigInt((b[idLen] ?? 0) & ((1 << (8 - sizeLen)) - 1));
    for (let i = 1; i < sizeLen; i++) size = size * 256n + BigInt(b[idLen + i] ?? 0);
    const unknown = size === (1n << BigInt(7 * sizeLen)) - 1n;
    const data = at + idLen + sizeLen;
    if (data > end || (!unknown && size > BigInt(end - data))) throw Error("truncated");
    return { id, data, end: unknown ? end : data + Number(size), unknown };
  }
  async uint(e: Element): Promise<number> {
    const n = e.end - e.data;
    if (e.unknown || n < 1 || n > 8) throw Error("uint");
    let v = 0;
    for (const b of await this.read(e.data, n)) v = v * 256 + b;
    if (!Number.isSafeInteger(v)) throw Error("integer-overflow");
    return v;
  }
  async children(e: Element): Promise<Element[]> {
    if (e.unknown) throw Error("unknown-child");
    const result: Element[] = [];
    for (let p = e.data; p < e.end;) {
      const c = await this.element(p, e.end);
      if (c.unknown) throw Error("unknown-child");
      result.push(c);
      p = c.end;
    }
    return result;
  }
}
// Opus TOC: frame configuration and frame count. No payload decode.
function opusMs(b: Uint8Array): number {
  const toc = b[0];
  if (toc === undefined) throw Error("empty-opus");
  const config = toc >> 3;
  const duration =
    config < 12
      ? ([10, 20, 40, 60][config % 4] ?? 0)
      : config < 16
        ? ([10, 20][config % 2] ?? 0)
        : ([2.5, 5, 10, 20][config % 4] ?? 0);
  const code = toc & 3;
  const count = code === 0 ? 1 : code === 3 ? (b[1] ?? 0) & 63 : 2;
  if (!count || duration * count > 120) throw Error("opus-frame-count");
  return duration * count;
}
export async function inspectWebmAudio(
  blob: Blob,
  expected: AudioExpectation,
  durationSeconds: number,
): Promise<AudioInspection> {
  let packets = 0,
    firstMs: number | null = null,
    endMs: number | null = null,
    maxGapMs = 0,
    repeatedTimestamps = 0,
    previous: number | null = null;
  const result = (status: AudioStatus, reason: string): AudioInspection => ({
    status,
    reason,
    packets,
    firstMs,
    endMs,
    maxGapMs,
    repeatedTimestamps,
  });
  if (
    expected === "unknown" ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    blob.type.split(";")[0] !== "video/webm"
  )
    return result("unverified", "unsupported-or-unknown-expectation");
  try {
    const rd = new Reader(blob);
    const header = await rd.element(0, blob.size);
    if (header.id !== 0x1a45dfa3 || header.unknown) throw Error("ebml");
    const seg = await rd.element(header.end, blob.size);
    if (seg.id !== 0x18538067 || seg.end !== blob.size) throw Error("segment");
    let scale = 1000000,
      audioTrack: number | null = null,
      tracksSeen = false,
      infoSeen = false;
    let clusterTime: number | null = null,
      clusterEnd: number | null = null,
      inCluster = false;
    const parseBlock = async (e: Element) => {
      if (audioTrack === null) return;
      if (clusterTime === null) throw Error("cluster-time");
      const b = await rd.read(e.data, Math.min(12, e.end - e.data));
      const lead = b[0] ?? 0;
      let n = 1;
      while (n <= 8 && !(lead & (1 << (8 - n)))) n++;
      if (n > 8 || b.length < n + 4) throw Error("block-header");
      let track = lead & ((1 << (8 - n)) - 1);
      for (let i = 1; i < n; i++) track = track * 256 + (b[i] ?? 0);
      if (!Number.isSafeInteger(track)) throw Error("track-number");
      if (track !== audioTrack) return;
      const flags = b[n + 2] ?? 0;
      if (flags & 6) throw Error("laced-opus-unsupported");
      let relative = (b[n] ?? 0) * 256 + (b[n + 1] ?? 0);
      if (relative >= 32768) relative -= 65536;
      const pts = ((clusterTime + relative) * scale) / 1e6;
      if (!Number.isFinite(pts)) throw Error("timestamp");
      const payload = e.data + n + 3;
      const packetDuration = opusMs(await rd.read(payload, Math.min(2, e.end - payload)));
      if (previous !== null && pts <= previous) repeatedTimestamps++;
      if (endMs !== null) maxGapMs = Math.max(maxGapMs, pts - endMs);
      if (firstMs === null) firstMs = pts;
      previous = pts;
      endMs = Math.max(endMs ?? -Infinity, pts + packetDuration);
      packets++;
    };
    for (let p = seg.data; p < seg.end;) {
      if (clusterEnd !== null && p === clusterEnd) {
        inCluster = false;
        clusterEnd = null;
        clusterTime = null;
      }
      const e = await rd.element(p, clusterEnd ?? seg.end);
      if (inCluster && clusterEnd === null && TOP.has(e.id)) {
        inCluster = false;
        clusterTime = null;
      }
      if (!inCluster && e.id === 0x1f43b675) {
        if (!tracksSeen || !infoSeen) throw Error("metadata-order");
        inCluster = true;
        clusterEnd = e.unknown ? null : e.end;
        clusterTime = null;
        p = e.data;
        continue;
      }
      if (e.unknown) throw Error("unsupported-unknown-element");
      if (inCluster) {
        if (e.id === 0xe7) clusterTime = await rd.uint(e);
        else if (e.id === 0xa3) await parseBlock(e);
        else if (e.id === 0xa0) {
          const cs = await rd.children(e);
          const bs = cs.filter((x) => x.id === 0xa1);
          if (bs.length !== 1) throw Error("block-group");
          const block = bs[0];
          if (!block) throw Error("block-group");
          await parseBlock(block);
        } else if (![0xa7, 0xab, 0x5854, 0xbf, 0xec].includes(e.id)) throw Error("cluster-layout");
      } else if (e.id === 0x1549a966) {
        if (infoSeen) throw Error("duplicate-info");
        infoSeen = true;
        for (const c of await rd.children(e)) if (c.id === 0x2ad7b1) scale = await rd.uint(c);
        if (scale <= 0) throw Error("scale");
      } else if (e.id === 0x1654ae6b) {
        if (tracksSeen) throw Error("duplicate-tracks");
        tracksSeen = true;
        for (const entry of await rd.children(e))
          if (entry.id === 0xae) {
            let type = 0,
              number = 0,
              codec = "";
            for (const c of await rd.children(entry)) {
              if (c.id === 0x83) type = await rd.uint(c);
              else if (c.id === 0xd7) number = await rd.uint(c);
              else if (c.id === 0x86) {
                const len = c.end - c.data;
                if (len > 64) throw Error("codec");
                codec = new TextDecoder().decode(await rd.read(c.data, len));
              } else if (c.id === 0x6d80) throw Error("content-encoding");
            }
            if (type === 2) {
              if (audioTrack !== null || !number || codec !== "A_OPUS")
                throw Error("audio-track-layout");
              audioTrack = number;
            }
          }
      }
      p = e.end;
    }
    if (!infoSeen || !tracksSeen) return result("unverified", "metadata-missing");
    if (audioTrack === null)
      return result(expected === "required" ? "missing" : "not-required", "no-audio-track");
    if (!packets) return result("missing", "declared-audio-without-packets");
    if (firstMs === null || endMs === null) return result("unverified", "timestamps-missing");
    if (
      repeatedTimestamps > 0 ||
      maxGapMs > GAP_MS ||
      Math.abs(firstMs) > EDGE_MS ||
      endMs < durationSeconds * 1000 - EDGE_MS ||
      endMs > durationSeconds * 1000 + EDGE_MS
    )
      return result("discontinuous", "packet-timeline");
    return result("verified", "opus-packet-timeline");
  } catch (e) {
    return result("unverified", e instanceof Error ? e.message : "parse-failed");
  }
}
