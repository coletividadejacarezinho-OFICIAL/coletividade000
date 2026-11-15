import { Download, Play, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "./ConfirmButton";
import { VideoReadySheet, type ReadyVideo } from "@/components/roleta/VideoReadySheet";
import { daysRemaining, videoSpace, type SavedVideo } from "@/lib/video-library";
import { uploadText, useVideos } from "@/lib/video-store";
import { formatElapsed, shareMessage } from "@/lib/video";
export function VideoLibrary({ drawId }: { drawId?: string }) {
  const { videos, statuses, load, remove } = useVideos();
  const [ready, setReady] = useState<ReadyVideo | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [files, setFiles] = useState<Record<string, File>>({});
  const shown = videos.filter((v) => !drawId || v.drawId === drawId);
  const prepare = async (video: SavedVideo): Promise<File | null> => {
    const existing = files[video.id];
    if (existing) return existing;
    setBusy(video.id);
    try {
      const file = new File([await load(video)], video.fileName, { type: video.mimeType });
      setFiles((f) => ({ ...f, [video.id]: file }));
      return file;
    } catch {
      toast.error("Não deu para abrir o vídeo. Conecte à internet e tente novamente.");
      return null;
    } finally {
      setBusy(null);
    }
  };
  const download = (file: File) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    toast("Procure o vídeo na pasta Downloads");
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  return (
    <section className="mt-4 space-y-3">
      <h3 className="font-display text-xl text-gold">{drawId ? "Vídeos" : "Meus vídeos"}</h3>
      {!drawId && (
        <p className="text-sm text-muted-foreground">
          Espaço ocupado: {videoSpace(shown.reduce((n, v) => n + v.size, 0))}
        </p>
      )}
      {!shown.length && (
        <p className="text-sm text-muted-foreground">Nenhum vídeo nos últimos 7 dias</p>
      )}
      {shown.map((video) => (
        <div key={video.id} className="space-y-2 border-b border-border pb-3">
          {!drawId && <p className="font-bold">{video.drawTitle}</p>}
          <p className="text-sm text-muted-foreground">
            {new Date(video.recordedAt).toLocaleString("pt-BR")} · {formatElapsed(video.duration)} ·
            Some em {daysRemaining(video)} dias
          </p>
          {video.winnerName && <p className="text-sm">Ganhador(a): {video.winnerName}</p>}
          {statuses[video.id] && (
            <p className="text-sm text-gold">{uploadText(statuses[video.id])}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              size="touch"
              className="min-w-0 whitespace-normal px-2 text-sm leading-tight"
              disabled={busy === video.id}
              onClick={async () => {
                const file = await prepare(video);
                if (file)
                  setReady({
                    id: video.id,
                    blob: file,
                    mimeType: video.mimeType,
                    fileName: video.fileName,
                    message: shareMessage(video.drawTitle, video.winnerName, video.prize),
                  });
              }}
            >
              <Play /> Assistir
            </Button>
            <Button
              variant="gold"
              size="touch"
              className="min-w-0 whitespace-normal px-2 text-sm leading-tight"
              disabled={busy === video.id}
              onClick={async () => {
                const file = files[video.id];
                if (!file) {
                  const prepared = await prepare(video);
                  if (prepared)
                    setReady({
                      id: video.id,
                      blob: prepared,
                      mimeType: video.mimeType,
                      fileName: video.fileName,
                      message: shareMessage(video.drawTitle, video.winnerName, video.prize),
                    });
                  return;
                }
                const text = shareMessage(video.drawTitle, video.winnerName, video.prize);
                try {
                  if (navigator.canShare?.({ files: [file] })) {
                    await navigator.share({ files: [file], text });
                    return;
                  }
                } catch (e) {
                  if (e instanceof DOMException && e.name === "AbortError") return;
                }
                download(file);
                toast("Procure o vídeo na pasta Downloads e mande pelo WhatsApp.");
              }}
            >
              <Share2 /> Mandar no WhatsApp
            </Button>
            <Button
              variant="soft"
              size="touch"
              className="min-w-0 whitespace-normal px-2 text-sm leading-tight"
              disabled={busy === video.id}
              onClick={async () => {
                const file = await prepare(video);
                if (file) download(file);
              }}
            >
              <Download /> Salvar no celular
            </Button>
            <ConfirmButton
              size="touch"
              confirmLabel="Confirmar apagar"
              onConfirm={() => void remove(video)}
            >
              <Trash2 /> Apagar
            </ConfirmButton>
          </div>
        </div>
      ))}
      <VideoReadySheet video={ready} onClose={() => setReady(null)} />
    </section>
  );
}
