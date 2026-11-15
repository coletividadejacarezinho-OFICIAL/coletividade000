import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MerchantPicker } from "@/components/app/MerchantPicker";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Quick window on the Roleta tab: change today's cortesia and shop without leaving. */
export function QuickPrizeSheet({ open, onOpenChange }: Props) {
  const { current, updateDraw } = useStore();
  const [prize, setPrize] = useState("");
  const [merchantId, setMerchantId] = useState("");
  const [openCount, setOpenCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    setPrize(current.prize);
    setMerchantId(current.merchantId ?? "");
    setOpenCount((n) => n + 1);
    // only when the window opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground={false}
      repositionInputs={false}
    >
      <DrawerContent className="mx-auto max-w-xl">
        <form
          className="flex min-h-0 flex-col"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              !(await updateDraw(current.id, {
                prize: prize.trim(),
                merchantId: merchantId || undefined,
              }))
            )
              return;
            toast.success("Cortesia e comércio salvos.");
            onOpenChange(false);
          }}
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-2xl font-normal text-gold">
              {current.title}
            </DrawerTitle>
            <DrawerDescription className="text-muted-foreground">
              Troque a cortesia e o comércio que oferece.
            </DrawerDescription>
          </DrawerHeader>

          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4">
            <div className="space-y-1.5">
              <Label htmlFor="quick-prize" className="text-base font-bold">
                Cortesia
              </Label>
              <Input
                id="quick-prize"
                value={prize}
                placeholder="Ex.: 1 pizza grande + refrigerante 2L"
                onChange={(e) => setPrize(e.target.value)}
                className="h-12 rounded-xl text-lg"
              />
            </div>
            <MerchantPicker
              idPrefix="quick"
              value={merchantId}
              onChange={setMerchantId}
              resetKey={openCount}
            />
          </div>

          <DrawerFooter className="pb-safe flex-row gap-3">
            <Button
              type="button"
              variant="soft"
              size="touch"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="gold" size="touch" className="flex-1 text-lg">
              Salvar
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
