import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { RecordMode } from "@/lib/roleta";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The last choice, shown marked. */
  last: RecordMode;
  onChoose: (mode: RecordMode) => void;
}

const OPTIONS: { mode: RecordMode; label: string; hint: string }[] = [
  { mode: "voice", label: "🎤 Só a voz", hint: "Roleta, sua voz e os sons" },
  { mode: "camera", label: "🎥 Voz e câmera", hint: "Também o seu rosto numa bolinha" },
];

export function RecordModeSheet({ open, onOpenChange, last, onChoose }: Props) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-w-xl">
        <DrawerHeader className="text-left">
          <DrawerTitle className="font-display text-2xl font-normal text-gold">
            Como você quer gravar?
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Escolha gravar só a voz ou a voz com a câmera.
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-3 px-4">
          {OPTIONS.map(({ mode, label, hint }) => {
            const marked = mode === last;
            return (
              <Button
                key={mode}
                variant={marked ? "gold" : "soft"}
                aria-pressed={marked}
                onClick={() => onChoose(mode)}
                className={cn(
                  "h-auto flex-col gap-0.5 rounded-2xl py-4 text-2xl",
                  !marked && "font-display",
                )}
              >
                <span>{label}</span>
                <span
                  className={cn(
                    "font-sans text-sm font-bold",
                    marked ? "text-primary-foreground/80" : "text-muted-foreground",
                  )}
                >
                  {marked ? `✓ Última escolha · ${hint}` : hint}
                </span>
              </Button>
            );
          })}
        </div>
        <DrawerFooter>
          <Button variant="soft" size="touch" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
