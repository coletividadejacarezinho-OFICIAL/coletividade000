import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { isAppData, reviveData, type AppData } from "./roleta";

const uploaded = new Map<string, string>();
export function clearCloudImages() {
  uploaded.clear();
}

export async function packCloudData(data: AppData): Promise<AppData> {
  const merchants = await Promise.all(
    data.merchants.map(async (merchant) => {
      const logo = merchant.logo;
      if (!logo?.startsWith("data:image/")) return merchant;
      let path = uploaded.get(logo);
      if (!path) {
        path = `${crypto.randomUUID()}.png`;
        const blob = await (await fetch(logo)).blob();
        const { error } = await supabase.storage
          .from("merchant-logos")
          .upload(path, blob, { contentType: blob.type });
        if (error) throw error;
        uploaded.set(logo, path);
      }
      return { ...merchant, logo: `storage:${path}` };
    }),
  );
  return { ...data, merchants };
}

export async function unpackCloudData(value: unknown): Promise<AppData> {
  if (!isAppData(value)) throw new Error("Dados inválidos");
  const merchants = await Promise.all(
    value.merchants.map(async (merchant) => {
      if (!merchant.logo?.startsWith("storage:")) return merchant;
      const path = merchant.logo.slice(8);
      const { data, error } = await supabase.storage.from("merchant-logos").download(path);
      if (error || !data) throw error ?? new Error("Logo indisponível");
      const logo = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(data);
      });
      uploaded.set(logo, path);
      return { ...merchant, logo };
    }),
  );
  return reviveData({ ...value, merchants });
}

export async function readCloudData() {
  const { data, error } = await supabase
    .from("roleta_state")
    .select("payload, revision")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return {
    data: data.payload === null ? null : await unpackCloudData(data.payload),
    revision: data.revision,
  };
}

export async function writeCloudData(data: AppData, revision: number) {
  const packed = await packCloudData(data);
  const { data: next, error } = await supabase.rpc("roleta_save", {
    expected_revision: revision,
    new_payload: JSON.parse(JSON.stringify(packed)) as Json,
  });
  if (error) throw error;
  return next;
}
