import { Download, Share2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatElapsed } from "@/lib/video";
import { prepareCompatibleMp4, verifyCompatiblePlayback } from "@/lib/video-export";
import { finalizationFromFileName, audioExpectationFromFileName } from "@/lib/video-integrity";
import { uploadText, useVideos } from "@/lib/video-store";

export interface ReadyVideo {
  id?: string;
  interrupted?: boolean;
  expectedDuration?: number;
  expectedBytes?: number;
  blob: Blob;
  mimeType: string;
  fileName: string;
  message: string;
}

interface Props {
  video: ReadyVideo | null;
  onClose: () => void;
}

function download(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast("Procure o vídeo na pasta Downloads");
}

export function VideoReadySheet({ video, onClose }: Props) {
  const { statuses, retry, videos } = useVideos();
  const [prepared, setPrepared] = useState<{
    video: ReadyVideo;
    blob?: Blob;
    duration?: number;
    error?: string;
  } | null>(null);
  const [progress, setProgress] = useState(0);
  const result = prepared?.video === video ? prepared : null;
  const exportBlob = result?.blob;
  const exportName = video?.fileName.replace(/\.(webm|mp4)$/i, "") + "-whatsapp.mp4";
  const url = useMemo(
    () => (video ? URL.createObjectURL(exportBlob ?? video.blob) : null),
    [video, exportBlob],
  );
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  useEffect(() => {
    if (!video) return;
    let active = true;
    setProgress(0);
    const expected = video.expectedDuration;
    const prepare = async () => {
      if (video.interrupted || finalizationFromFileName(video.fileName) !== "normal" || !expected)
        throw Error("gravação não concluída normalmente");
      const blob = await prepareCompatibleMp4(
        video.blob,
        expected,
        video.expectedBytes,
        audioExpectationFromFileName(video.fileName),
        (n) => {
          if (active) setProgress(Math.round(n * 100));
        },
      );
      const duration = await verifyCompatiblePlayback(blob, expected);
      if (active) setPrepared({ video, blob, duration });
    };
    void prepare().catch((error) => {
      if (active)
        setPrepared({
          video,
          error: error instanceof Error ? error.message : "conversão não concluída",
        });
    });
    return () => {
      active = false;
    };
  }, [video]);

  const share = async () => {
    if (!video || !url || !exportBlob) return;
    const file = new File([exportBlob], exportName, { type: "video/mp4" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: video.message, title: video.message });
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    download(url, exportName);
    try {
      await navigator.clipboard?.writeText(video.message);
    } catch {
      // clipboard may be blocked; the download still happened
    }
    toast(
      "Este celular não compartilha daqui. Procure o vídeo na pasta Downloads e mande pelo WhatsApp.",
      {
        duration: 6000,
      },
    );
  };

  return (
    <Drawer
      open={!!video}
      onOpenChange={(o) => !o && onClose()}
      shouldScaleBackground={false}
      handleOnly
    >
      <DrawerContent className="mx-auto max-w-xl">
        <DrawerHeader className="pb-2 text-left">
          <DrawerTitle className="font-display text-2xl font-normal text-gold">
            {!result
              ? "Preparando MP4 para WhatsApp…"
              : !!result.blob
                ? "Vídeo conferido"
                : "Vídeo não validado — recuperação"}
          </DrawerTitle>
          <DrawerDescription className="text-muted-foreground">{video?.message}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 px-4">
          {video?.interrupted && (
            <p role="alert" className="mb-2 text-center text-sm font-bold text-gold">
              A gravação parou antes do fim. Este é o vídeo até onde deu.
            </p>
          )}
          {video && (
            <p role="status" className="mb-2 text-center text-sm font-bold text-gold">
              {!result
                ? "Convertendo e conferindo o vídeo… " + progress + "%"
                : !!result.blob
                  ? "Conferência básica de vídeo e áudio aprovada. Confira a reprodução antes de enviar."
                  : "Não foi possível preparar uma cópia compatível: " +
                    result.error +
                    ". O original permanece salvo para recuperação."}
              {result?.duration != null && <> · duração medida: {formatElapsed(result.duration)}</>}
              {video.expectedDuration != null && (
                <> · esperada: {formatElapsed(video.expectedDuration)}</>
              )}
              {<> · {(video.blob.size / 1048576).toFixed(1)} MB</>}
            </p>
          )}
          {video?.id && (
            <p role="status" className="mb-2 text-center text-sm font-bold text-gold">
              {statuses[video.id]
                ? uploadText(statuses[video.id])
                : "Estado de armazenamento não confirmado"}
            </p>
          )}
          {url && (
            <video
              key={url}
              src={url}
              controls
              playsInline
              className="mx-auto max-h-[52dvh] w-auto rounded-2xl border border-border bg-night"
            />
          )}
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Quando salvo na nuvem, este vídeo fica disponível por 7 dias. Guarde uma cópia no
            celular.
          </p>
        </div>
        <DrawerFooter className="pb-safe gap-2">
          {video?.id &&
            ["failed", "waiting", "local-failed"].includes(statuses[video.id]?.state ?? "") && (
              <Button
                variant="soft"
                size="touch"
                onClick={() => {
                  const saved = videos.find((v) => v.id === video.id);
                  if (saved) void retry(saved);
                }}
              >
                Tentar salvar na nuvem novamente
              </Button>
            )}
          <Button
            variant="gold"
            size="xl"
            className="w-full"
            disabled={!exportBlob}
            onClick={() => void share()}
          >
            <Share2 /> Mandar no WhatsApp
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              size="touch"
              onClick={() =>
                url && video && download(url, exportBlob ? exportName : video.fileName)
              }
            >
              <Download /> {exportBlob ? "Salvar MP4 no celular" : "Salvar para recuperação"}
            </Button>
            <Button variant="soft" size="touch" onClick={onClose}>
              <X /> Fechar
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
