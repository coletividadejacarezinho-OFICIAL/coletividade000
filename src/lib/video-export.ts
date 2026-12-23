import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  EncodedPacketSink,
  Input,
  Mp4OutputFormat,
  Output,
  canEncodeAudio,
  type InputTrack,
} from "mediabunny";
import { checkContainer, probeVideo } from "./video-integrity";
import { formatElapsed } from "./video";
import type { AudioExpectation } from "./webm-audio-integrity";

async function trackTimeline(track: InputTrack, expected: number, audio: boolean, output: boolean) {
  const spans: [number, number][] = [];
  for await (const packet of new EncodedPacketSink(track).packets(undefined, undefined, {
    metadataOnly: true,
  })) {
    if (
      !Number.isFinite(packet.timestamp) ||
      !Number.isFinite(packet.duration) ||
      packet.duration <= 0 ||
      spans.length >= 150000
    )
      throw Error("pacotes inválidos");
    spans.push([packet.timestamp, packet.timestamp + packet.duration]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const tolerance = Math.max(2, expected * 0.02);
  if (!spans.length || Math.abs(spans[0]![0]) > tolerance) throw Error("início da trilha ausente");
  let end = spans[0]![1];
  for (const [start, stop] of spans.slice(1)) {
    if (start - end > (audio ? 0.25 : 1))
      throw Error(audio ? "lacuna no áudio" : "lacuna no vídeo");
    end = Math.max(end, stop);
  }
  if (Math.abs(end - expected) > tolerance) {
    const trackName = audio ? "áudio" : "imagem";
    const fileName = output ? "do MP4 preparado" : "da gravação original";
    throw Error(
      `${trackName} ${fileName} chegou a ${formatElapsed(end)} de ${formatElapsed(expected)}`,
    );
  }
}

async function verifyTracks(
  input: Input,
  expected: number,
  audio: AudioExpectation,
  output = false,
) {
  const videos = await input.getVideoTracks();
  const audios = await input.getAudioTracks();
  if (videos.length !== 1 || audios.length > 1 || (audio === "required" && audios.length !== 1))
    throw Error("trilhas ausentes ou inesperadas");
  if (
    output &&
    ((await videos[0]!.getCodec()) !== "avc" ||
      (audios[0] && (await audios[0].getCodec()) !== "aac"))
  )
    throw Error("codecs incompatíveis");
  await trackTimeline(videos[0]!, expected, false, output);
  if (audios[0]) await trackTimeline(audios[0], expected, true, output);
  return audios.length;
}

// Preserve raw file in the library; prepare a separate conventional MP4 for export.
export async function prepareCompatibleMp4(
  blob: Blob,
  expected: number,
  expectedBytes: number | undefined,
  audio: AudioExpectation,
  progress?: (n: number) => void,
): Promise<Blob> {
  if (
    !Number.isFinite(expected) ||
    expected <= 0 ||
    audio === "unknown" ||
    !blob.size ||
    (expectedBytes !== undefined && blob.size !== expectedBytes)
  )
    throw Error("origem não confirmada");
  if (blob.size > 160 * 1024 * 1024)
    throw Error("arquivo grande demais para conversão segura neste navegador");
  if ((await checkContainer(blob)) === false) throw Error("arquivo original truncado");
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(blob) });
  let verified: Input | undefined;
  try {
    const audioCount = await verifyTracks(input, expected, audio);
    if (audioCount && !(await canEncodeAudio("aac"))) {
      const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
      registerAacEncoder();
    }
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const conversion = await Conversion.init({
      input,
      output,
      video: { codec: "avc" },
      audio: { codec: "aac" },
    });
    if (!conversion.isValid || conversion.discardedTracks.length)
      throw Error("celular não suporta converter todas as trilhas");
    if (progress) conversion.onProgress = progress;
    await conversion.execute();
    if (!target.buffer) throw Error("conversão vazia");
    const mp4 = new Blob([target.buffer], { type: "video/mp4" });
    if ((await checkContainer(mp4)) !== true) throw Error("MP4 de saída inválido");
    verified = new Input({ formats: ALL_FORMATS, source: new BlobSource(mp4) });
    if ((await verifyTracks(verified, expected, audio, true)) !== audioCount)
      throw Error("trilha de áudio perdida");
    return mp4;
  } finally {
    verified?.dispose();
    input.dispose();
  }
}

export async function verifyCompatiblePlayback(blob: Blob, expected: number) {
  const probe = await probeVideo(blob, 20000);
  if (
    !probe.decoded ||
    probe.observed === null ||
    Math.abs(probe.observed - expected) > Math.max(2, expected * 0.02)
  )
    throw Error("reprodução final não confirmada");
  return probe.observed;
}
