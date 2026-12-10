import { Download, Share2, X } from "lucide-react";
import { useEffect, useMemo } from "react";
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
import { isMp4 } from "@/lib/video";
import { uploadText, useVideos } from "@/lib/video-store";

export interface ReadyVideo {
  id?: string;
  interrupted?: boolean;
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
  const { statuses } = useVideos();
  const url = useMemo(() => (video ? URL.createObjectURL(video.blob) : null), [video]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const share = async () => {
    if (!video || !url || video.interrupted) return;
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
            {video?.interrupted ? "Gravação parcial — recuperação" : "Vídeo do sorteio pronto"}
          </DrawerTitle>
          <DrawerDescription className="text-muted-foreground">{video?.message}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 px-4">
          {video?.interrupted && (
            <p role="alert" className="mb-2 text-center text-sm font-bold text-gold">
              A gravação parou antes do fim. Este é o vídeo até onde deu.
            </p>
          )}
          {video?.id && (
            <p role="status" className="mb-2 text-center text-sm font-bold text-gold">
              {uploadText(statuses[video.id] ?? { state: "saved", progress: 100 })}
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
            Este vídeo fica na nuvem por 7 dias. Salve no celular se quiser guardar para sempre.
          </p>
        </div>
        <DrawerFooter className="pb-safe gap-2">
          <Button variant="gold" size="xl" className="w-full" disabled={!!video?.interrupted} onClick={() => void share()}>
            <Share2 /> Mandar no WhatsApp
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              size="touch"
              onClick={() => url && video && download(url, video.fileName)}
            >
              <Download /> Salvar no celular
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
