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
  fileName: "sorteio-teste-01-01-2026.mp4",
  expectedDuration: 104.638,
  expectedBytes: original.size,
  mimeType: original.type,
  blob: original,
  message: "Teste",
};
const share = vi.fn();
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
      static override createObjectURL() {
        return "blob:test";
      }
      static override revokeObjectURL() {}
    },
  );
  vi.mocked(prepareCompatibleMp4).mockResolvedValue(output);
  vi.mocked(verifyCompatiblePlayback).mockResolvedValue(104.6);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([video.fileName, "gravacao-v2-audio-" + video.fileName])(
  "shares only the verified export for %s",
  async (fileName) => {
    render(<VideoReadySheet video={{ ...video, fileName }} onClose={vi.fn()} />);
    expect(screen.queryByText("Compartilhar")).toBeNull();
    fireEvent.click(await screen.findByText("Compartilhar"));
    expect(prepareCompatibleMp4).toHaveBeenCalledWith(
      original,
      104.638,
      original.size,
      "required",
      expect.any(Function),
    );
    expect(verifyCompatiblePlayback).toHaveBeenCalledWith(output, 104.638);
    expect(share).toHaveBeenCalledWith({
      files: [
        expect.objectContaining({
          size: output.size,
          type: "video/mp4",
          name: expect.stringMatching(/-whatsapp\.mp4$/),
        }),
      ],
    });
  },
);

it("keeps the document option when Web Share cannot send this file", async () => {
  navigator.canShare = () => false;
  render(<VideoReadySheet video={video} onClose={vi.fn()} />);
  await screen.findByText("Vídeo conferido");
  expect(screen.getByText("Salvar MP4 para WhatsApp")).toBeEnabled();
  expect(screen.queryByText("Compartilhar")).toBeNull();
});

it("does not offer a failed export for download or sharing", async () => {
  vi.mocked(verifyCompatiblePlayback).mockRejectedValueOnce(new Error("duração incompatível"));
  render(<VideoReadySheet video={video} onClose={vi.fn()} />);
  await screen.findByText(/duração incompatível/);
  expect(screen.queryByText("Compartilhar")).toBeNull();
  expect(screen.queryByText("Salvar MP4 para WhatsApp")).toBeNull();
  expect(screen.getByText("Salvar original")).toBeEnabled();
  expect(share).not.toHaveBeenCalled();
});
