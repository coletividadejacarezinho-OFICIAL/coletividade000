// Experimental fragmented MP4 audio timeline checker. Never treats unknown layouts as verified.
import type { AudioExpectation, AudioInspection, AudioStatus } from "./webm-audio-integrity";
interface Box {
  type: string;
  start: number;
  data: number;
  end: number;
}
const GAP_MS = 250,
  EDGE_MS = 500,
  MAX_BOXES = 100000,
  MAX_SAMPLES = 250000;
class Reader {
  private offset = -1;
  private cache = new Uint8Array(0);
  private count = 0;
  constructor(private blob: Blob) {}
  async read(at: number, n: number): Promise<Uint8Array> {
    if (
      !Number.isSafeInteger(at) ||
      !Number.isSafeInteger(n) ||
      at < 0 ||
      n < 1 ||
      at + n > this.blob.size ||
      n > 16 * 1024 * 1024
    )
      throw Error("bounds");
    if (at < this.offset || at + n > this.offset + this.cache.length || this.offset < 0) {
      this.offset = at;
      this.cache = new Uint8Array(
        await this.blob.slice(at, Math.min(this.blob.size, at + Math.max(65536, n))).arrayBuffer(),
      );
    }
    return this.cache.subarray(at - this.offset, at - this.offset + n);
  }
  async boxes(start: number, end: number): Promise<Box[]> {
    const list: Box[] = [];
    for (let at = start; at < end;) {
      if (++this.count > MAX_BOXES || end - at < 8) throw Error("box-limit-or-header");
      const b = await this.read(at, Math.min(16, end - at));
      const d = view(b);
      let n = d.getUint32(0),
        h = 8;
      if (n === 1) {
        if (b.length < 16) throw Error("large-box");
        n = Number(d.getBigUint64(8));
        h = 16;
      }
      if (!Number.isSafeInteger(n) || n < h || at + n > end)
        throw Error("box-bounds-or-unknown-size");
      list.push({ type: ascii(b.subarray(4, 8)), start: at, data: at + h, end: at + n });
      at += n;
    }
    return list;
  }
  async content(b: Box) {
    return this.read(b.data, b.end - b.data);
  }
}
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const ascii = (b: Uint8Array) => String.fromCharCode(...b);
function only(boxes: Box[], type: string): Box {
  const found = boxes.filter((b) => b.type === type);
  if (found.length !== 1 || !found[0]) throw Error("missing-or-duplicate-" + type);
  return found[0];
}
function opusMs(b: Uint8Array) {
  const toc = b[0];
  if (toc === undefined) throw Error("opus-empty");
  const c = toc >> 3;
  const frame =
    c < 12 ? [10, 20, 40, 60][c % 4] : c < 16 ? [10, 20][c % 2] : [2.5, 5, 10, 20][c % 4];
  const count = (toc & 3) === 0 ? 1 : (toc & 3) === 3 ? (b[1] ?? 0) & 63 : 2;
  if (!frame || !count || frame * count > 120) throw Error("opus-toc");
  return frame * count;
}
// Restrict AAC to explicit, ordinary AAC-LC AudioSpecificConfig (no extensions, no 960-frame mode).
function aacMs(esds: Uint8Array, rate: number): number {
  const configs: Uint8Array[] = [];
  function scan(start: number, end: number, depth: number) {
    if (depth > 4) throw Error("descriptor-depth");
    for (let p = start; p < end;) {
      const tag = esds[p++];
      let len = 0,
        done = false;
      for (let i = 0; i < 4; i++) {
        const x = esds[p++];
        if (x === undefined || p > end) throw Error("descriptor-length");
        len = len * 128 + (x & 127);
        if (!(x & 128)) {
          done = true;
          break;
        }
      }
      const z = p + len;
      if (!done || z > end) throw Error("descriptor-bounds");
      if (tag === 3) {
        if (len < 3) throw Error("es-id");
        const flags = esds[p + 2] ?? 0;
        if (flags & 0xe0) throw Error("es-flags");
        scan(p + 3, z, depth + 1);
      } else if (tag === 4) {
        if (len < 13 || esds[p] !== 0x40) throw Error("aac-object-type");
        scan(p + 13, z, depth + 1);
      } else if (tag === 5) {
        if (configs.length) throw Error("duplicate-asc");
        configs.push(esds.slice(p, z));
      }
      p = z;
    }
  }
  scan(4, esds.length, 0);
  const config = configs[0];
  if (!config || config.length < 2 || config.length > 5) throw Error("asc-length");
  const bits = (config[0] ?? 0) * 256 + (config[1] ?? 0);
  const object = bits >> 11,
    index = (bits >> 7) & 15,
    channels = (bits >> 3) & 15;
  const rates = [
    96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350,
  ];
  if (object !== 2 || rates[index] !== rate || !channels || (bits & 7) !== 0)
    throw Error("unsupported-aac-config");
  // Reject an explicitly signalled SBR/PS extension; zero-padding or disabled SBR allowed.
  if (config.length > 2) {
    let tail = 0;
    for (const x of config.subarray(2)) tail = tail * 256 + x;
    if (tail !== 0 && !(config.length === 5 && tail === 0x56e500))
      throw Error("unsupported-aac-extension");
  }
  return (1024 * 1000) / rate;
}
export async function inspectMp4Audio(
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
    blob.type.split(";")[0] !== "video/mp4"
  )
    return result("unverified", "unknown-expectation-or-format");
  try {
    const r = new Reader(blob),
      top = await r.boxes(0, blob.size),
      moov = only(top, "moov"),
      mc = await r.boxes(moov.data, moov.end);
    let track: number | null = null,
      scale = 0,
      codec = "",
      fixedDuration = 0;
    for (const trak of mc.filter((b) => b.type === "trak")) {
      const tc = await r.boxes(trak.data, trak.end),
        mdia = only(tc, "mdia"),
        md = await r.boxes(mdia.data, mdia.end);
      const handler = await r.content(only(md, "hdlr"));
      if (ascii(handler.subarray(8, 12)) !== "soun") continue;
      if (track !== null) throw Error("multiple-audio-tracks");
      const tk = await r.content(only(tc, "tkhd")),
        hd = await r.content(only(md, "mdhd"));
      if (![0, 1].includes(tk[0] ?? -1) || ![0, 1].includes(hd[0] ?? -1))
        throw Error("header-version");
      track = view(tk).getUint32(tk[0] === 1 ? 20 : 12);
      scale = view(hd).getUint32(hd[0] === 1 ? 20 : 12);
      if (!track || !scale) throw Error("track-timescale");
      const minf = only(md, "minf"),
        stbl = only(await r.boxes(minf.data, minf.end), "stbl"),
        st = await r.boxes(stbl.data, stbl.end),
        stsd = only(st, "stsd");
      const sd = await r.read(stsd.data, 8);
      if (view(sd).getUint32(4) !== 1) throw Error("sample-descriptions");
      const entries = await r.boxes(stsd.data + 8, stsd.end);
      if (entries.length !== 1 || !entries[0]) throw Error("sample-entry");
      const entry = entries[0];
      codec = entry.type;
      if (codec !== "Opus" && codec !== "mp4a") throw Error("unsupported-audio-codec");
      if (entry.end - entry.data < 28) throw Error("sample-entry-length");
      const h = await r.read(entry.data, 28);
      if (view(h).getUint16(8) !== 0) throw Error("audio-entry-version");
      if (codec === "mp4a") {
        const rate = view(h).getUint32(24) / 65536;
        const esds = only(await r.boxes(entry.data + 28, entry.end), "esds");
        fixedDuration = aacMs(await r.content(esds), rate);
      }
      const stts = await r.content(only(st, "stts"));
      if (view(stts).getUint32(4) !== 0) throw Error("nonfragmented-audio-unsupported");
    }
    if (track === null)
      return result(expected === "required" ? "missing" : "not-required", "no-audio-track");
    const mvex = only(mc, "mvex");
    let trexDuration = 0,
      trexSize = 0,
      trexFound = false;
    for (const b of (await r.boxes(mvex.data, mvex.end)).filter((x) => x.type === "trex")) {
      const d = view(await r.content(b));
      if (d.getUint32(4) !== track) continue;
      if (trexFound || d.getUint32(8) !== 1) throw Error("trex-description");
      trexFound = true;
      trexDuration = d.getUint32(12);
      trexSize = d.getUint32(16);
    }
    if (!trexFound) throw Error("missing-trex");
    const mdats = top.filter((b) => b.type === "mdat");
    for (const moof of top.filter((b) => b.type === "moof")) {
      for (const traf of (await r.boxes(moof.data, moof.end)).filter((b) => b.type === "traf")) {
        const tc = await r.boxes(traf.data, traf.end),
          hd = view(await r.content(only(tc, "tfhd")));
        if (hd.getUint32(4) !== track) continue;
        const flags = hd.getUint32(0) & 0xffffff;
        if (flags & ~0x03003b || flags & 0x010000) throw Error("tfhd-flags");
        let p = 8,
          base = moof.start;
        if (flags & 1) {
          base = Number(hd.getBigUint64(p));
          p += 8;
        } else if (!(flags & 0x020000)) throw Error("implicit-base-unsupported");
        if (!Number.isSafeInteger(base) || base < 0) throw Error("base-offset");
        if (flags & 2) {
          if (hd.getUint32(p) !== 1) throw Error("description-index");
          p += 4;
        }
        const dd = flags & 8 ? hd.getUint32(p) : trexDuration;
        p += flags & 8 ? 4 : 0;
        const ds = flags & 16 ? hd.getUint32(p) : trexSize;
        p += flags & 16 ? 4 : 0;
        if (flags & 32) p += 4;
        if (p !== hd.byteLength) throw Error("tfhd-length");
        const dt = view(await r.content(only(tc, "tfdt"))),
          v = dt.getUint8(0);
        if (v !== 0 && v !== 1) throw Error("tfdt-version");
        let time = v === 1 ? Number(dt.getBigUint64(4)) : dt.getUint32(4);
        if (!Number.isSafeInteger(time)) throw Error("decode-time");
        let offset: number | null = null;
        for (const run of tc.filter((b) => b.type === "trun")) {
          const d = view(await r.content(run));
          const version = d.getUint8(0),
            fl = d.getUint32(0) & 0xffffff,
            count = d.getUint32(4);
          if (version > 1 || fl & ~0xf05 || count > MAX_SAMPLES - packets)
            throw Error("trun-flags-or-limit");
          let q = 8;
          if (fl & 1) {
            offset = base + d.getInt32(q);
            q += 4;
          } else if (offset === null) throw Error("missing-run-offset");
          if (fl & 4) q += 4;
          for (let i = 0; i < count; i++) {
            const duration = fl & 0x100 ? d.getUint32(q) : dd;
            q += fl & 0x100 ? 4 : 0;
            const size = fl & 0x200 ? d.getUint32(q) : ds;
            q += fl & 0x200 ? 4 : 0;
            if (fl & 0x400) q += 4;
            if (fl & 0x800) {
              if (d.getUint32(q) !== 0) throw Error("audio-composition-offset");
              q += 4;
            }
            if (
              !duration ||
              !size ||
              offset === null ||
              !Number.isSafeInteger(offset) ||
              !mdats.some((b) => offset! >= b.data && offset! + size <= b.end)
            )
              throw Error("sample-bounds-or-duration");
            const actual =
              codec === "Opus" ? opusMs(await r.read(offset, Math.min(2, size))) : fixedDuration;
            const pts = (time * 1000) / scale;
            if (previous !== null && pts <= previous) repeatedTimestamps++;
            if (endMs !== null) maxGapMs = Math.max(maxGapMs, pts - endMs);
            if (firstMs === null) firstMs = pts;
            previous = pts;
            endMs = Math.max(endMs ?? -Infinity, pts + actual);
            packets++;
            time += duration;
            offset += size;
            if (!Number.isSafeInteger(time)) throw Error("timeline-overflow");
          }
          if (q !== d.byteLength) throw Error("trun-length");
        }
      }
    }
    if (!packets || firstMs === null || endMs === null)
      return result("missing", "no-audio-samples");
    if (
      repeatedTimestamps ||
      maxGapMs > GAP_MS ||
      Math.abs(firstMs) > EDGE_MS ||
      Math.abs(endMs - durationSeconds * 1000) > EDGE_MS
    )
      return result("discontinuous", "audio-packet-timeline");
    return result("verified", "fragmented-mp4-audio-timeline");
  } catch (e) {
    return result("unverified", e instanceof Error ? e.message : "parse-failed");
  }
}
