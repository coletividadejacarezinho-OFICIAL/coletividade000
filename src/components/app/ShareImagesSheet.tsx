import { Download, MessageSquareText, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { WhatsAppIcon } from "@/components/app/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Text under the title; receives how many images were made. */
  description: (total: number) => ReactNode;
  /** Changes whenever the images must be made again. */
  renderKey: string;
  render: () => Promise<Blob[]>;
  fileName: (index: number, total: number) => string;
  alt: (index: number, total: number) => string;
  shareText: () => string;
}

interface Ready {
  files: File[];
  urls: string[];
}

function download(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Portrait image preview with "Mandar imagem no WhatsApp", "Mandar como texto" and "Salvar". */
export function ShareImagesSheet({
  open,
  onOpenChange,
  title,
  description,
  renderKey,
  render,
  fileName,
  alt,
  shareText,
}: Props) {
  const [ready, setReady] = useState<Ready | null>(null);
  const [failed, setFailed] = useState(false);

  // images are made as soon as the sheet opens, so the share buttons work on the first tap
  useEffect(() => {
    if (!open) return;
    let alive = true;
    let urls: string[] = [];
    setReady(null);
    setFailed(false);
    render()
      .then((blobs) => {
        if (!alive) return;
        const files = blobs.map(
          (b, i) => new File([b], fileName(i, blobs.length), { type: "image/png" }),
        );
        urls = blobs.map((b) => URL.createObjectURL(b));
        setReady({ files, urls });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      for (const u of urls) URL.revokeObjectURL(u);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- renderKey covers the inputs
  }, [open, renderKey]);

  const saveAll = () => {
    if (!ready) return;
    ready.urls.forEach((u, i) => {
      const f = ready.files[i];
      if (f) window.setTimeout(() => download(u, f.name), i * 400);
    });
  };

  const shareImages = async () => {
    if (!ready) return;
    try {
      if (navigator.canShare?.({ files: ready.files })) {
        await navigator.share({ files: ready.files });
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    saveAll();
    toast(
      ready.files.length > 1
        ? "Este celular não compartilha daqui. As imagens foram salvas: mande pelo WhatsApp."
        : "Este celular não compartilha daqui. A imagem foi salva: mande pelo WhatsApp.",
      { duration: 6000 },
    );
  };

  const sendText = async () => {
    const text = shareText();
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const total = ready?.files.length ?? 0;

  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false} handleOnly>
      <DrawerContent className="mx-auto max-h-[96dvh] max-w-xl">
        <DrawerHeader className="pb-2 text-left">
          <DrawerTitle className="font-display text-2xl font-normal text-gold">{title}</DrawerTitle>
          <DrawerDescription className="text-muted-foreground">
            {description(total)}
          </DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 px-4">
          {ready ? (
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-contain pb-2">
              {ready.urls.map((u, i) => (
                <img
                  key={u}
                  src={u}
                  alt={alt(i, total)}
                  className="mx-auto aspect-[9/16] h-[50dvh] shrink-0 snap-center rounded-2xl border border-border bg-night"
                />
              ))}
            </div>
          ) : (
            <div className="mx-auto flex aspect-[9/16] h-[50dvh] items-center justify-center rounded-2xl border border-border bg-night p-6 text-center text-lg font-bold text-muted-foreground">
              {failed
                ? "Não deu para montar a imagem. Tente mandar como texto."
                : "Montando a imagem…"}
            </div>
          )}
        </div>

        <DrawerFooter className="pb-safe gap-2">
          <Button
            variant="gold"
            size="xl"
            className="w-full"
            disabled={!ready}
            onClick={() => void shareImages()}
          >
            <WhatsAppIcon /> Mandar imagem no WhatsApp
          </Button>
          <Button variant="soft" size="xl" className="w-full" onClick={() => void sendText()}>
            <MessageSquareText /> Mandar como texto
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              size="touch"
              className="whitespace-normal px-2 leading-tight"
              disabled={!ready}
              onClick={saveAll}
            >
              <Download /> Salvar imagem no celular
            </Button>
            <Button variant="soft" size="touch" onClick={() => onOpenChange(false)}>
              <X /> Fechar
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
