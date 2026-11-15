import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { MerchantLogo } from "@/components/app/MerchantLogo";
import { shrinkLogo } from "@/components/app/merchantImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface MerchantValues {
  name: string;
  logo?: string | undefined;
  address: string;
  contact: string;
}

export const EMPTY_MERCHANT: MerchantValues = {
  name: "",
  logo: undefined,
  address: "",
  contact: "",
};

interface Props {
  idPrefix: string;
  values: MerchantValues;
  onChange: (values: MerchantValues) => void;
}

/** Shop fields: name (required), gallery logo, address, Instagram/WhatsApp. */
export function MerchantFields({ idPrefix, values, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const set = (patch: Partial<MerchantValues>) => onChange({ ...values, ...patch });

  const pick = async (file: File) => {
    setLoading(true);
    try {
      set({ logo: await shrinkLogo(file) });
    } catch {
      toast.error("Não deu para abrir essa imagem. Escolha outra.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-name`} className="text-base font-bold">
          Nome do comércio
        </Label>
        <Input
          id={`${idPrefix}-name`}
          value={values.name}
          placeholder="Ex.: Pizzaria do Centro"
          onChange={(e) => set({ name: e.target.value })}
          className="h-12 rounded-xl text-lg"
        />
      </div>

      <div className="space-y-1.5">
        <span className="text-base font-bold">Logo ou foto</span>
        <div className="flex items-center gap-3">
          <MerchantLogo logo={values.logo} name={values.name} className="h-20 w-20" />
          <div className="flex flex-1 flex-col gap-2">
            <Button
              type="button"
              variant="soft"
              size="touch"
              disabled={loading}
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus />{" "}
              {loading ? "Abrindo…" : values.logo ? "Trocar imagem" : "Escolher da galeria"}
            </Button>
            {values.logo && (
              <Button
                type="button"
                variant="ghost"
                size="touch"
                className="text-muted-foreground"
                onClick={() => set({ logo: undefined })}
              >
                <Trash2 /> Tirar imagem
              </Button>
            )}
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void pick(f);
            e.target.value = "";
          }}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-address`} className="text-base font-bold">
          Cidade / endereço <span className="font-semibold text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id={`${idPrefix}-address`}
          value={values.address}
          placeholder="Ex.: Rua Paraná, 120 · Jacarezinho"
          onChange={(e) => set({ address: e.target.value })}
          className="h-12 rounded-xl text-lg"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-contact`} className="text-base font-bold">
          Instagram ou WhatsApp{" "}
          <span className="font-semibold text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id={`${idPrefix}-contact`}
          value={values.contact}
          placeholder="Ex.: @pizzariadocentro ou (43) 99999-0000"
          onChange={(e) => set({ contact: e.target.value })}
          className="h-12 rounded-xl text-lg"
        />
      </div>
    </div>
  );
}

export function cleanMerchantValues(v: MerchantValues): MerchantValues {
  return {
    name: v.name.replace(/\s+/g, " ").trim(),
    logo: v.logo,
    address: v.address.trim(),
    contact: v.contact.trim(),
  };
}
