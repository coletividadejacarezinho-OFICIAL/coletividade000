import { describe, expect, it } from "vitest";
import {
  classifyVideo,
  recordedFileName,
  finalizationFromFileName,
  audioExpectationFromFileName,
  type IntegrityInput,
} from "./video-integrity";
const good: IntegrityInput = {
  expected: 240,
  observed: 240,
  bytes: 100,
  expectedBytes: 100,
  finalization: "normal",
  decoded: true,
  structure: true,
};
describe("video share eligibility", () => {
  it("accepts verified normal media", () => expect(classifyVideo(good).allowShare).toBe(true));
  it.each<Partial<IntegrityInput>>([
    { observed: 9 },
    { structure: false },
    { structure: null },
    { bytes: 99 },
    { finalization: "interrupted" },
    { finalization: "unknown" },
    { observed: null },
    { expected: null },
    { observed: Infinity },
    { decoded: false },
    { bytes: 0 },
    { observed: 235 },
  ])("blocks unsafe media %j", (patch) =>
    expect(classifyVideo({ ...good, ...patch }).allowShare).toBe(false),
  );
  it("accepts duration inside tolerance", () =>
    expect(classifyVideo({ ...good, observed: 236 }).allowShare).toBe(true));
  it("retains interruption marker across reload", () =>
    expect(finalizationFromFileName(recordedFileName("sorteio.mp4", true))).toBe("interrupted"));
  it("retains normal-stop marker across reload", () =>
    expect(finalizationFromFileName(recordedFileName("sorteio.webm", false))).toBe("normal"));
  it("does not assume old media completed", () =>
    expect(finalizationFromFileName("sorteio-gravacao-v1.mp4")).toBe("unknown"));
});

it.each(["required", "not-required", "unknown"] as const)(
  "persists audio expectation %s",
  (audio) => {
    for (const interrupted of [false, true]) {
      const fileName = recordedFileName("sorteio.mp4", interrupted, audio);
      expect(audioExpectationFromFileName(fileName)).toBe(audio);
      expect(finalizationFromFileName(fileName)).toBe(interrupted ? "interrupted" : "normal");
    }
  },
);
