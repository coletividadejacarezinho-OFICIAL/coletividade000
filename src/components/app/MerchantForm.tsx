import { useEffect, useRef, useState } from "react";

import {
  EMPTY_MERCHANT,
  MerchantFields,
  cleanMerchantValues,
  type MerchantValues,
} from "@/components/app/MerchantFields";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { Merchant } from "@/lib/roleta";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void | Promise<unknown>;
  editing?: Merchant | null;
  onSubmit: (values: MerchantValues) => void | Promise<unknown>;
}

export function MerchantForm({ open, onOpenChange, editing, onSubmit }: Props) {
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const [values, setValues] = useState<MerchantValues>(EMPTY_MERCHANT);

  useEffect(() => {
    if (!open) return;
    setValues(
      editing
        ? {
            name: editing.name,
            logo: editing.logo,
            address: editing.address,
            contact: editing.contact,
          }
        : EMPTY_MERCHANT,
    );
  }, [open, editing]);

  const clean = cleanMerchantValues(values);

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
            if (lock.current) return;
            lock.current = true;
            setSaving(true);
            try {
              if (clean.name) await onSubmit(clean);
            } finally {
              lock.current = false;
              setSaving(false);
            }
          }}
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-2xl font-normal text-gold">
              {editing ? "Editar comércio" : "Novo comércio"}
            </DrawerTitle>
            <DrawerDescription className="text-muted-foreground">
              Fica salvo para usar de novo em outros dias.
            </DrawerDescription>
          </DrawerHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4">
            <MerchantFields idPrefix="merchant" values={values} onChange={setValues} />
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
            <Button
              type="submit"
              variant="gold"
              size="touch"
              className="flex-1 text-lg"
              disabled={!clean.name || saving}
            >
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
