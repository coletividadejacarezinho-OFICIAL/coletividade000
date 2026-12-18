import { describe, expect, it } from "vitest";
import {
  classifyVideo,
  exportAudioExpectation,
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

describe("export of saved recordings", () => {
  const old = "sorteio-teste-01-01-2026.mp4";
  it.each([old, "gravacao-v1-" + old])("requires full audio verification for %s", (name) => {
    expect(exportAudioExpectation(name, false, 400, 400)).toBe("required");
    expect(() => exportAudioExpectation(name, true, 400, 400)).toThrow();
    expect(() => exportAudioExpectation(name, undefined, 400, 401)).toThrow();
    expect(() => exportAudioExpectation(name, undefined, 400, undefined)).toThrow();
  });
  it.each(["outro.mp4", "recuperacao-v1-" + old, recordedFileName(old, true, "required")])(
    "rejects interrupted or unidentified recordings %s",
    (name) => expect(() => exportAudioExpectation(name, undefined, 400, 400)).toThrow(),
  );
  it("preserves explicit silent recordings", () => {
    expect(
      exportAudioExpectation(recordedFileName(old, false, "not-required"), false, 400, 400),
    ).toBe("not-required");
  });
});
