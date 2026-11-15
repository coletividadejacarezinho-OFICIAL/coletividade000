import { ShareImagesSheet } from "@/components/app/ShareImagesSheet";
import { renderListImages, type ListImageInfo } from "@/components/app/listImage";
import { listImageFileName, listShareText } from "@/lib/lista";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  info: ListImageInfo;
}

export function ListShareSheet({ open, onOpenChange, info }: Props) {
  return (
    <ShareImagesSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Lista para o grupo"
      description={(total) => (
        <>
          {info.names.length} participantes
          {total > 1 ? ` · ${total} imagens (deslize para ver)` : ""}
        </>
      )}
      renderKey={JSON.stringify(info)}
      render={() => renderListImages(info)}
      fileName={(i, total) => listImageFileName(info.title, info.date, i, total)}
      alt={(i, total) => `Lista de participantes, parte ${i + 1} de ${total}`}
      shareText={() => listShareText(info)}
    />
  );
}
