import { useState } from "react";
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
import type { BackupPreview } from "@/lib/backup";

export function RestoreBackupSheet({
  preview,
  onCancel,
  onRestore,
}: {
  preview: BackupPreview | null;
  onCancel: () => void;
  onRestore: (preview: BackupPreview) => Promise<boolean>;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <Drawer
      open={preview !== null}
      onOpenChange={(open) => {
        if (!open && !saving) onCancel();
      }}
      dismissible={!saving}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="font-display text-2xl text-gold">Restaurar cópia</DrawerTitle>
          <DrawerDescription className="text-lg">
            {preview &&
              `Esta cópia tem ${preview.draws} sorteios, ${preview.names} nomes e ${preview.merchants} comércios, de ${new Date(preview.createdAt).toLocaleDateString("pt-BR")}.`}
          </DrawerDescription>
        </DrawerHeader>
        <p className="px-4 text-center text-lg font-bold">
          Isso vai substituir tudo o que está na sua conta agora. Continuar?
        </p>
        <DrawerFooter>
          <Button
            variant="gold"
            size="touch"
            disabled={saving}
            onClick={async () => {
              if (!preview || saving) return;
              setSaving(true);
              try {
                if (await onRestore(preview)) {
                  toast.success("Cópia restaurada");
                  onCancel();
                }
              } catch {
                toast.error("Não foi possível salvar. Conecte à internet e tente novamente.");
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? "Salvando…" : "Restaurar"}
          </Button>
          <Button variant="soft" size="touch" disabled={saving} onClick={onCancel}>
            Cancelar
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
