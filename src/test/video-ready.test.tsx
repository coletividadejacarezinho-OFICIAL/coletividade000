import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { VideoReadySheet, type ReadyVideo } from "@/components/roleta/VideoReadySheet";
import { prepareCompatibleMp4, verifyCompatiblePlayback } from "@/lib/video-export";

vi.mock("@/lib/video-store", () => ({ useVideos: () => ({ statuses: {}, videos: [] }) }));
vi.mock("@/lib/video-export", () => ({
  prepareCompatibleMp4: vi.fn(),
  verifyCompatiblePlayback: vi.fn(),
}));

const original = new Blob(["original"], { type: "video/mp4" });
const output = new Blob(["validated-mp4"], { type: "video/mp4" });
const video: ReadyVideo = {
  id: "54b383c2-b163-4f8b-9fd8-d6f234ee85d9",
  fileName: "sorteio-teste-01-01-2026.mp4",
  expectedDuration: 104.638,
  expectedBytes: original.size,
  mimeType: original.type,
  blob: original,
  message: "Teste",
};
const share = vi.fn();
const createObjectURL = vi.fn(() => "blob:test");
beforeEach(() => {
  vi.stubGlobal("navigator", {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    share,
    canShare: () => true,
  });
  vi.stubGlobal(
    "URL",
    class extends URL {
      static override createObjectURL = createObjectURL;
      static override revokeObjectURL() {}
    },
  );
  vi.mocked(prepareCompatibleMp4).mockResolvedValue(output);
  vi.mocked(verifyCompatiblePlayback).mockResolvedValue(104.6);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([video.fileName, "gravacao-v2-audio-" + video.fileName])(
  "downloads only the verified export for %s",
  async (fileName) => {
    render(<VideoReadySheet video={{ ...video, fileName }} onClose={vi.fn()} />);
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
    expect(screen.getByText("Salvar MP4 para enviar como documento")).toBeDisabled();
    await screen.findByText("Vídeo conferido");
    createObjectURL.mockClear();
    fireEvent.click(screen.getByText("Salvar MP4 para enviar como documento"));
    expect(prepareCompatibleMp4).toHaveBeenCalledWith(
      original,
      104.638,
      original.size,
      "required",
      expect.any(Function),
    );
    expect(verifyCompatiblePlayback).toHaveBeenCalledWith(output, 104.638);
    expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(output);
    expect(downloads).toEqual([
      "01m44s-sorteio-teste-01-01-2026-54b383c2-b163-4f8b-9fd8-d6f234ee85d9-whatsapp.mp4",
    ]);
    expect(screen.queryByRole("button", { name: "Compartilhar" })).not.toBeInTheDocument();
    expect(share).not.toHaveBeenCalled();
    expect(screen.getByText(/No WhatsApp, abra clipe/)).toHaveTextContent(
      "clipe → Documento → Downloads",
    );
    expect(screen.getByText(downloads[0]!)).toBeVisible();
  },
);

it("offers the original for recovery after an interrupted capture", async () => {
  render(<VideoReadySheet video={{ ...video, interrupted: true }} onClose={vi.fn()} />);
  await screen.findByText(/gravação interrompida/);
  expect(prepareCompatibleMp4).not.toHaveBeenCalled();
  expect(screen.getByText("Salvar original")).toBeEnabled();
  expect(screen.queryByText("Salvar MP4 para enviar como documento")).toBeNull();
});

it("does not offer a failed export for download or sharing", async () => {
  vi.mocked(verifyCompatiblePlayback).mockRejectedValueOnce(new Error("duração incompatível"));
  render(<VideoReadySheet video={video} onClose={vi.fn()} />);
  await screen.findByText(/duração incompatível/);
  expect(screen.queryByText("Compartilhar")).toBeNull();
  expect(screen.queryByText("Salvar MP4 para enviar como documento")).toBeNull();
  expect(screen.getByText("Salvar original")).toBeEnabled();
  expect(share).not.toHaveBeenCalled();
});
