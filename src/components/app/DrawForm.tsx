import { useEffect, useState } from "react";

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
import type { Draw } from "@/lib/roleta";

export interface DrawFormValues {
  title: string;
  prize: string;
  copyParticipants: boolean;
  removeWinner: boolean;
}

interface DrawFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: Draw | null;
  onSubmit: (values: DrawFormValues) => void;
}

export function DrawForm({ open, onOpenChange, editing, onSubmit }: DrawFormProps) {
  const [values, setValues] = useState<DrawFormValues>({
    title: "Enigma Premiado",
    prize: "",
    copyParticipants: false,
    removeWinner: true,
  });

  useEffect(() => {
    if (!open) return;
    setValues(
      editing
        ? {
            title: editing.title,
            prize: editing.prize,
            copyParticipants: false,
            removeWinner: editing.removeWinner,
          }
        : { title: "Enigma Premiado", prize: "", copyParticipants: false, removeWinner: true },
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
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              ...values,
              title: values.title.trim() || "Enigma Premiado",
              prize: values.prize.trim(),
            });
          }}
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-2xl font-normal text-gold">
              {editing ? "Editar sorteio" : "Novo sorteio"}
            </DrawerTitle>
            <DrawerDescription className="text-muted-foreground">
              {editing
                ? "Mude o nome, o prêmio ou a regra do ganhador."
                : "Preencha e toque em Criar."}
            </DrawerDescription>
          </DrawerHeader>

          <div className="space-y-4 px-4">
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
              <Label htmlFor="draw-prize" className="text-base font-bold">
                Produto sorteado
              </Label>
              <Input
                id="draw-prize"
                value={values.prize}
                placeholder="Ex.: Cesta de café da manhã"
                onChange={(e) => setValues((v) => ({ ...v, prize: e.target.value }))}
                className="h-12 rounded-xl text-lg"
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
