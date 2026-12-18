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
import { exportAudioExpectation } from "@/lib/video-integrity";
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

function download(blob: Blob, fileName: string) {
  // Independent URL: closing the preview must not revoke an in-progress download.
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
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
  const [savedForShare, setSavedForShare] = useState<ReadyVideo | null>(null);
  const result = prepared?.video === video ? prepared : null;
  const exportBlob = result?.blob;
  const exportName = video?.fileName.replace(/\.(webm|mp4)$/i, "") + "-whatsapp.mp4";
  // Only pass the verified, non-fragmented MP4 to the system share sheet.
  const shareFile = useMemo(() => {
    if (!exportBlob || !navigator.share || !navigator.canShare) return null;
    try {
      const file = new File([exportBlob], exportName, { type: "video/mp4" });
      return navigator.canShare({ files: [file] }) ? file : null;
    } catch {
      return null;
    }
  }, [exportBlob, exportName]);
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
      if (!expected) throw Error("duração da gravação indisponível");
      const blob = await prepareCompatibleMp4(
        video.blob,
        expected,
        video.expectedBytes,
        exportAudioExpectation(
          video.fileName,
          video.interrupted,
          video.blob.size,
          video.expectedBytes,
        ),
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
    if (!shareFile) return;
    try {
      await navigator.share({ files: [shareFile] });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error("Não foi possível compartilhar. Salve o MP4 e envie como documento.");
    }
  };

  const saveDocument = async () => {
    if (!video || !exportBlob) return;
    download(exportBlob, exportName);
    setSavedForShare(video);
    try {
      await navigator.clipboard?.writeText(video.message);
    } catch {
      // The caption remains visible above and can be copied manually.
    }
    toast("No WhatsApp, use o clipe > Documento e escolha o MP4 em Downloads.", {
      duration: 10000,
    });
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
              : result.blob
                ? "Vídeo conferido"
                : "Vídeo não validado — recuperação"}
          </DrawerTitle>
          <DrawerDescription className="text-muted-foreground">{video?.message}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 overflow-y-auto px-4">
          {video?.interrupted && (
            <p role="alert" className="mb-2 text-center text-sm font-bold text-gold">
              A gravação parou antes do fim. Este é o vídeo até onde deu.
            </p>
          )}
          {video && (
            <p role="status" className="mb-2 text-center text-sm font-bold text-gold">
              {!result
                ? "Convertendo e conferindo o vídeo… " + progress + "%"
                : result.blob
                  ? "MP4 conferido. Para evitar cortes no WhatsApp, salve e envie como documento."
                  : "Não foi possível preparar uma cópia compatível: " +
                    result.error +
                    ". Use Salvar original para guardar o arquivo."}
              {result?.duration != null && <> · duração medida: {formatElapsed(result.duration)}</>}
              {video.expectedDuration != null && (
                <> · esperada: {formatElapsed(video.expectedDuration)}</>
              )}
              {<> · {((exportBlob ?? video.blob).size / 1048576).toFixed(1)} MB</>}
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
          {exportBlob && (
            <p role="status" className="mt-2 break-words text-center text-sm text-gold">
              {savedForShare === video ? "Abra o WhatsApp: " : "Para enviar sem conversão: "}
              clipe → Documento → Downloads → {exportName}. Não selecione Galeria/Vídeo.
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
          {!result?.error && (
            <Button
              variant="gold"
              size="xl"
              className="h-auto min-h-14 w-full whitespace-normal py-2 text-base"
              disabled={!exportBlob}
              onClick={() => void saveDocument()}
            >
              <Download /> Salvar MP4 para WhatsApp
            </Button>
          )}
          <div className={exportBlob && !shareFile ? "grid" : "grid grid-cols-2 gap-2"}>
            {shareFile ? (
              <Button
                variant="soft"
                size="touch"
                className="min-w-0 px-2 text-sm"
                onClick={() => void share()}
              >
                <Share2 /> Compartilhar
              </Button>
            ) : (
              !exportBlob &&
              video && (
                <Button
                  variant="soft"
                  size="touch"
                  className="h-auto min-h-12 whitespace-normal px-2 text-sm"
                  onClick={() => download(video.blob, video.fileName)}
                >
                  <Download /> Salvar original
                </Button>
              )
            )}
            <Button variant="soft" size="touch" onClick={onClose}>
              <X /> Fechar
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
