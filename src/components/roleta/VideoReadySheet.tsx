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
import { isMp4, formatElapsed } from "@/lib/video";
import {
  inspectVideo,
  finalizationFromFileName,
  audioExpectationFromFileName,
  type Probe,
  type IntegrityResult,
} from "@/lib/video-integrity";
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
  const url = useMemo(() => (video ? URL.createObjectURL(video.blob) : null), [video]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const [checked, setChecked] = useState<{
    video: ReadyVideo;
    result: Probe & IntegrityResult;
  } | null>(null);
  const result = checked?.video === video ? checked?.result : undefined;
  useEffect(() => {
    if (!video) return;
    let active = true;
    void inspectVideo(
      video.blob,
      video.expectedDuration ?? null,
      video.expectedBytes,
      video.interrupted ? "interrupted" : finalizationFromFileName(video.fileName),
      audioExpectationFromFileName(video.fileName),
    ).then((value) => {
      if (active) setChecked({ video, result: value });
    });
    return () => {
      active = false;
    };
  }, [video]);

  const share = async () => {
    if (!video || !url || video.interrupted || result?.allowShare !== true) return;
    const file = new File([video.blob], video.fileName, {
      type: video.mimeType.split(";")[0] ?? "video/mp4",
    });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: video.message, title: video.message });
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    download(url, video.fileName);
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
              ? "Conferindo vídeo…"
              : result.allowShare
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
                ? "Verificando duração, estrutura e trilha de áudio…"
                : result.allowShare
                  ? "Conferência básica de vídeo e áudio aprovada. Confira a reprodução antes de enviar."
                  : "Não foi possível confirmar vídeo e áudio completos. Salve o arquivo para recuperação; o envio automático está bloqueado."}
              {result?.observed != null && <> · duração medida: {formatElapsed(result.observed)}</>}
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
          {video && !isMp4(video.mimeType) && (
            <p className="mt-2 text-center text-sm font-bold text-muted-foreground">
              Este celular só grava em WebM, não em MP4. O WhatsApp pode não aceitar.
            </p>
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
            disabled={!!video?.interrupted || result?.allowShare !== true}
            onClick={() => void share()}
          >
            <Share2 /> Mandar no WhatsApp
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              size="touch"
              onClick={() => url && video && download(url, video.fileName)}
            >
              <Download /> {result?.allowShare ? "Salvar no celular" : "Salvar para recuperação"}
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
