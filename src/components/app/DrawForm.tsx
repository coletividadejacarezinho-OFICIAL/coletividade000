import { useEffect, useRef, useState } from "react";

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
import { Switch } from "@/components/ui/switch";
import { toISODate, type Draw } from "@/lib/roleta";

export interface DrawFormValues {
  title: string;
  prize: string;
  merchantId: string; // "" = no shop
  date: string; // YYYY-MM-DD
  copyParticipants: boolean;
  removeWinner: boolean;
}

interface DrawFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void | Promise<unknown>;
  editing?: Draw | null;
  onSubmit: (values: DrawFormValues) => void | Promise<unknown>;
}

const fresh = (): DrawFormValues => ({
  title: "Enigma Premiado",
  prize: "",
  merchantId: "",
  date: toISODate(new Date()),
  copyParticipants: false,
  removeWinner: true,
});

export function DrawForm({ open, onOpenChange, editing, onSubmit }: DrawFormProps) {
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const [values, setValues] = useState<DrawFormValues>(fresh);

  useEffect(() => {
    if (!open) return;
    setValues(
      editing
        ? {
            title: editing.title,
            prize: editing.prize,
            merchantId: editing.merchantId ?? "",
            date: editing.date,
            copyParticipants: false,
            removeWinner: editing.removeWinner,
          }
        : fresh(),
    );
  }, [open, editing]);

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
              await onSubmit({
                ...values,
                title: values.title.trim() || "Enigma Premiado",
                prize: values.prize.trim(),
                date: /^\d{4}-\d{2}-\d{2}$/.test(values.date) ? values.date : toISODate(new Date()),
              });
            } finally {
              lock.current = false;
              setSaving(false);
            }
          }}
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-2xl font-normal text-gold">
              {editing ? "Editar sorteio" : "Novo sorteio"}
            </DrawerTitle>
            <DrawerDescription className="text-muted-foreground">
              {editing
                ? "Mude o nome, o comércio, a cortesia, a data ou a regra do ganhador."
                : "Preencha e toque em Criar."}
            </DrawerDescription>
          </DrawerHeader>

          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4">
            <div className="space-y-1.5">
              <Label htmlFor="draw-title" className="text-base font-bold">
                Nome do sorteio
              </Label>
              <Input
                id="draw-title"
                value={values.title}
                onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
                className="h-12 rounded-xl text-lg"
              />
            </div>

            <MerchantPicker
              idPrefix="draw"
              value={values.merchantId}
              onChange={(merchantId) => setValues((v) => ({ ...v, merchantId }))}
              resetKey={open}
              allowLogoChange={open && !!editing}
            />

            <div className="space-y-1.5">
              <Label htmlFor="draw-prize" className="text-base font-bold">
                Cortesia
              </Label>
              <Input
                id="draw-prize"
                value={values.prize}
                placeholder="Ex.: 1 pizza grande + refrigerante 2L"
                onChange={(e) => setValues((v) => ({ ...v, prize: e.target.value }))}
                className="h-12 rounded-xl text-lg"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="draw-date" className="text-base font-bold">
                Data do sorteio
              </Label>
              <Input
                id="draw-date"
                type="date"
                value={values.date}
                onChange={(e) => setValues((v) => ({ ...v, date: e.target.value }))}
                className="h-12 rounded-xl text-lg [color-scheme:dark]"
              />
            </div>

            {!editing && (
              <label className="flex items-center justify-between gap-4 rounded-2xl bg-secondary p-4">
                <span className="text-base font-bold">
                  Usar os mesmos participantes do sorteio atual
                </span>
                <Switch
                  checked={values.copyParticipants}
                  onCheckedChange={(c) => setValues((v) => ({ ...v, copyParticipants: c }))}
                />
              </label>
            )}
            <label className="flex items-center justify-between gap-4 rounded-2xl bg-secondary p-4">
              <span className="text-base font-bold">Tirar o ganhador da roleta depois</span>
              <Switch
                checked={values.removeWinner}
                onCheckedChange={(c) => setValues((v) => ({ ...v, removeWinner: c }))}
              />
            </label>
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
              disabled={saving}
              variant="gold"
              size="touch"
              className="flex-1 text-lg"
            >
              {saving ? "Salvando..." : editing ? "Salvar" : "Criar"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
