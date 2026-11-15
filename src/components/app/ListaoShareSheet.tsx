import { ShareImagesSheet } from "@/components/app/ShareImagesSheet";
import { renderListaoImages } from "@/components/app/listaoImage";
import {
  LISTAO_TITLE,
  companiesLabel,
  listaoFileName,
  listaoShareText,
  type ListaoEntry,
} from "@/lib/listao";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: ListaoEntry[];
  today: string;
}

export function ListaoShareSheet({ open, onOpenChange, entries, today }: Props) {
  const key = JSON.stringify([
    today,
    entries.map((e) => [e.merchant.id, e.merchant.name, e.merchant.logo?.length, e.count]),
  ]);
  return (
    <ShareImagesSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`🎉 ${LISTAO_TITLE}`}
      description={(total) => (
        <>
          {companiesLabel(entries.length)}
          {total > 1 ? ` · ${total} imagens (deslize para ver)` : ""}
        </>
      )}
      renderKey={key}
      render={() => renderListaoImages(entries, today)}
      fileName={(i, total) => listaoFileName(today, i, total)}
      alt={(i, total) => `${LISTAO_TITLE}, parte ${i + 1} de ${total}`}
      shareText={() => listaoShareText(entries, today)}
    />
  );
}
