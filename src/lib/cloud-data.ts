import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { isAppData, reviveData, type AppData } from "./roleta";

const pendingCleanup = new Map<string, Set<string>>();
const confirmedPaths = new Map<string, Set<string>>();
const uploaded = new Map<string, string>();
export function clearCloudImages() {
  uploaded.clear();
  pendingCleanup.clear();
  confirmedPaths.clear();
}

export async function packCloudData(data: AppData, userId: string): Promise<AppData> {
  const merchants = await Promise.all(
    data.merchants.map(async (merchant) => {
      const logo = merchant.logo;
      if (!logo?.startsWith("data:image/")) return merchant;
      let path = uploaded.get(`${userId}:${logo}`);
      if (!path) {
        path = `${userId}/${crypto.randomUUID()}.png`;
        const blob = await (await fetch(logo)).blob();
        const { error } = await supabase.storage
          .from("merchant-logos")
          .upload(path, blob, { contentType: blob.type });
        if (error) throw error;
        uploaded.set(`${userId}:${logo}`, path);
      }
      return { ...merchant, logo: `storage:${path}` };
    }),
  );
  return { ...data, merchants };
}

export async function unpackCloudData(value: unknown, userId: string): Promise<AppData> {
  if (!isAppData(value)) throw new Error("Dados inválidos");
  const merchants = await Promise.all(
    value.merchants.map(async (merchant) => {
      if (!merchant.logo?.startsWith("storage:")) return merchant;
      const path = merchant.logo.slice(8);
      try {
        const { data, error } = await supabase.storage.from("merchant-logos").download(path);
        if (error || !data) throw error ?? new Error("Logo indisponível");
        const logo = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(data);
        });
        uploaded.set(`${userId}:${logo}`, path);
        return { ...merchant, logo };
      } catch {
        // Retain the private reference for future retries and saves; the UI shows an initial.
        return merchant;
      }
    }),
  );
  const result = reviveData({ ...value, merchants });
  confirmedPaths.set(userId, logoPaths(value, userId));
  return result;
}

export async function readCloudData(userId: string) {
  const { data, error } = await supabase
    .from("roleta_account_state")
    .select("payload, revision")
    .eq("user_id", userId)
    .single();
  if (error) throw error;
  return {
    data: data.payload === null ? null : await unpackCloudData(data.payload, userId),
    revision: data.revision,
  };
}

function logoPaths(data: AppData, userId: string): Set<string> {
  return new Set(
    data.merchants.flatMap((m) => {
      const path = m.logo?.startsWith("storage:")
        ? m.logo.slice(8)
        : m.logo
          ? uploaded.get(`${userId}:${m.logo}`)
          : undefined;
      return path ? [path] : [];
    }),
  );
}

export async function writeCloudData(data: AppData, revision: number, userId: string) {
  const packed = await packCloudData(data, userId);
  const { data: next, error } = await supabase.rpc("roleta_save", {
    expected_revision: revision,
    new_payload: JSON.parse(JSON.stringify(packed)) as Json,
  });
  if (error) throw error;
  const before = confirmedPaths.get(userId) ?? new Set<string>();
  const after = logoPaths(packed, userId);
  const cleanup = pendingCleanup.get(userId) ?? new Set<string>();
  for (const path of before) if (!after.has(path)) cleanup.add(path);
  for (const path of after) cleanup.delete(path);
  confirmedPaths.set(userId, after);
  pendingCleanup.set(userId, cleanup);
  if (cleanup.size) {
    const paths = [...cleanup];
    try {
      const result = await supabase.storage.from("merchant-logos").remove(paths);
      if (!result.error) {
        for (const path of paths) cleanup.delete(path);
        for (const [key, path] of uploaded) if (paths.includes(path)) uploaded.delete(key);
      }
    } catch {
      /* retry on the next confirmed save; never turn a confirmed save into failure */
    }
  }
  return next;
}
