import { Download, MessageSquareText, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { WhatsAppIcon } from "@/components/app/WhatsAppIcon";
import { renderListImages, type ListImageInfo } from "@/components/app/listImage";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { listImageFileName, listShareText } from "@/lib/lista";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  info: ListImageInfo;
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

export function ListShareSheet({ open, onOpenChange, info }: Props) {
  const [ready, setReady] = useState<Ready | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(info);

  // images are made as soon as the sheet opens, so the share buttons work on the first tap
  useEffect(() => {
    if (!open) return;
    let alive = true;
    let urls: string[] = [];
    setReady(null);
    setFailed(false);
    renderListImages(info)
      .then((blobs) => {
        if (!alive) return;
        const files = blobs.map(
          (b, i) =>
            new File([b], listImageFileName(info.title, info.date, i, blobs.length), {
              type: "image/png",
            }),
        );
        urls = blobs.map((b) => URL.createObjectURL(b));
        setReady({ files, urls });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      for (const u of urls) URL.revokeObjectURL(u);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers info
  }, [open, key]);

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

  const shareText = async () => {
    const text = listShareText(info);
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
          <DrawerTitle className="font-display text-2xl font-normal text-gold">
            Lista para o grupo
          </DrawerTitle>
          <DrawerDescription className="text-muted-foreground">
            {info.names.length} participantes
            {total > 1 ? ` · ${total} imagens (deslize para ver)` : ""}
          </DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 px-4">
          {ready ? (
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-contain pb-2">
              {ready.urls.map((u, i) => (
                <img
                  key={u}
                  src={u}
                  alt={`Lista de participantes, parte ${i + 1} de ${total}`}
                  className="mx-auto aspect-[9/16] h-[50dvh] shrink-0 snap-center rounded-2xl border border-primary/40 bg-emerald-deep"
                />
              ))}
            </div>
          ) : (
            <div className="mx-auto flex aspect-[9/16] h-[50dvh] items-center justify-center rounded-2xl border border-primary/30 bg-emerald-deep p-6 text-center text-lg font-bold text-muted-foreground">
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
          <Button variant="soft" size="xl" className="w-full" onClick={() => void shareText()}>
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
