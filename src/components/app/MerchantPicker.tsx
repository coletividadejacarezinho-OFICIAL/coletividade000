import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ChangeMerchantLogo } from "@/components/app/ChangeMerchantLogo";
import { MerchantLogo } from "@/components/app/MerchantLogo";
import {
  EMPTY_MERCHANT,
  MerchantFields,
  cleanMerchantValues,
  type MerchantValues,
} from "@/components/app/MerchantFields";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { createMerchant } from "@/lib/roleta";
import { useStore } from "@/lib/store";

interface Props {
  idPrefix: string;
  /** "" = no shop */
  value: string;
  onChange: (merchantId: string) => void;
  /** Resets the inline "new shop" form when this changes (e.g. sheet opened). */
  resetKey?: unknown;
  allowLogoChange?: boolean;
}

/** "Comércio que oferece": pick a saved shop or register a new one right there. */
export function MerchantPicker({ idPrefix, value, onChange, resetKey, allowLogoChange = false }: Props) {
  const { data, addMerchant, updateMerchant, canEdit } = useStore();
  const merchants = data.merchants;
  const [adding, setAdding] = useState(false);
  const [newMerchant, setNewMerchant] = useState<MerchantValues>(EMPTY_MERCHANT);

  useEffect(() => {
    setAdding(false);
    setNewMerchant(EMPTY_MERCHANT);
  }, [resetKey]);

  const selected = merchants.find((m) => m.id === value);
  const cleanNew = cleanMerchantValues(newMerchant);

  const saveNewMerchant = async () => {
    if (!cleanNew.name) return;
    const m = createMerchant(cleanNew);
    if (!(await addMerchant(m))) return;
    onChange(m.id);
    setAdding(false);
    setNewMerchant(EMPTY_MERCHANT);
    toast.success("Comércio salvo.");
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`${idPrefix}-merchant`} className="text-base font-bold">
        Comércio que oferece
      </Label>
      <div className="flex items-center gap-3">
        {selected && (
          <MerchantLogo logo={selected.logo} name={selected.name} className="h-12 w-12" />
        )}
        <select
          id={`${idPrefix}-merchant`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-field px-3 text-lg font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
      {allowLogoChange && selected && !adding && <ChangeMerchantLogo key={selected.id+":"+String(resetKey)} merchant={selected} canEdit={canEdit} save={updateMerchant}/>}
      {adding ? (
        <div className="mt-2 space-y-3 rounded-2xl border border-border bg-secondary/60 p-3">
          <p className="font-display text-lg text-gold">Novo comércio</p>
          <MerchantFields
            idPrefix={`${idPrefix}-new-merchant`}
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
  );
}
