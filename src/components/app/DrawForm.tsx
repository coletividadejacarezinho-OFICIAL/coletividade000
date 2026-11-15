import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MerchantLogo } from "@/components/app/MerchantLogo";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createMerchant, toISODate, type Draw } from "@/lib/roleta";
import { useStore } from "@/lib/store";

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
  onOpenChange: (open: boolean) => void;
  editing?: Draw | null;
  onSubmit: (values: DrawFormValues) => void;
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
  const { data, addMerchant } = useStore();
  const merchants = data.merchants;
  const [values, setValues] = useState<DrawFormValues>(fresh);
  const [adding, setAdding] = useState(false);
  const [newMerchant, setNewMerchant] = useState<MerchantValues>(EMPTY_MERCHANT);

  useEffect(() => {
    if (!open) return;
    setAdding(false);
    setNewMerchant(EMPTY_MERCHANT);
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

  const selected = merchants.find((m) => m.id === values.merchantId);
  const cleanNew = cleanMerchantValues(newMerchant);

  const saveNewMerchant = () => {
    if (!cleanNew.name) return;
    const m = createMerchant(cleanNew);
    addMerchant(m);
    setValues((v) => ({ ...v, merchantId: m.id }));
    setAdding(false);
    setNewMerchant(EMPTY_MERCHANT);
    toast.success("Comércio salvo.");
  };

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground={false}
      repositionInputs={false}
    >
      <DrawerContent className="mx-auto max-h-[94dvh] max-w-xl">
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              ...values,
              title: values.title.trim() || "Enigma Premiado",
              prize: values.prize.trim(),
              date: /^\d{4}-\d{2}-\d{2}$/.test(values.date) ? values.date : toISODate(new Date()),
            });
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

            <div className="space-y-1.5">
              <Label htmlFor="draw-merchant" className="text-base font-bold">
                Comércio que oferece
              </Label>
              <div className="flex items-center gap-3">
                {selected && (
                  <MerchantLogo logo={selected.logo} name={selected.name} className="h-12 w-12" />
                )}
                <select
                  id="draw-merchant"
                  value={values.merchantId}
                  onChange={(e) => setValues((v) => ({ ...v, merchantId: e.target.value }))}
                  className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-lg font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">
                    {merchants.length ? "Escolha o comércio" : "Nenhum comércio salvo ainda"}
                  </option>
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              {adding ? (
                <div className="mt-2 space-y-3 rounded-2xl border border-primary/30 bg-secondary/60 p-3">
                  <p className="font-display text-lg text-gold">Novo comércio</p>
                  <MerchantFields
                    idPrefix="draw-new-merchant"
                    values={newMerchant}
                    onChange={setNewMerchant}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="soft"
                      size="touch"
                      className="flex-1"
                      onClick={() => setAdding(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      variant="gold"
                      size="touch"
                      className="flex-1"
                      disabled={!cleanNew.name}
                      onClick={saveNewMerchant}
                    >
                      Salvar comércio
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="soft"
                  size="touch"
                  className="mt-1 w-full"
                  onClick={() => setAdding(true)}
                >
                  <Plus /> Cadastrar novo comércio
                </Button>
              )}
            </div>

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
            <Button type="submit" variant="gold" size="touch" className="flex-1 text-lg">
              {editing ? "Salvar" : "Criar"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
