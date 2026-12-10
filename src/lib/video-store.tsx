import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useAccount } from "./account";
import {
  deleteCloudVideo,
  downloadCloudVideo,
  finishVideo,
  listCloudVideos,
  reserveVideo,
} from "./cloud-videos";
import { syncVideo } from "./video-sync";
import {
  listQueuedVideos,
  putQueuedVideo,
  removeQueuedVideo,
  removeUploadedVideo,
} from "./video-queue";
import { expiresAt, recentVideos, type SavedVideo } from "./video-library";
export interface UploadStatus {
  state: "saving" | "waiting" | "saved" | "local-failed" | "failed" | "listed";
  progress: number;
}
interface Videos {
  videos: SavedVideo[];
  statuses: Record<string, UploadStatus>;
  enqueue: (video: SavedVideo, blob: Blob) => Promise<void>;
  retry: (video: SavedVideo) => Promise<void>;
  load: (video: SavedVideo) => Promise<Blob>;
  remove: (video: SavedVideo) => Promise<boolean>;
}
const Context = createContext<Videos | null>(null);
export function VideoProvider({ children }: { children: ReactNode }) {
  const { userId, verified } = useAccount();
  const [videos, setVideos] = useState<SavedVideo[]>([]);
  const [statuses, setStatuses] = useState<Record<string, UploadStatus>>({});
  const active = useRef<AbortController | null>(null);
  const running = useRef(false);
  const memory = useRef(new Map<string, Blob>());
  const alive = useRef(true);
  const deleted = useRef(new Set<string>());
  const memoryOnly = useRef(new Map<string, SavedVideo>());
  const persisting = useRef(new Set<string>());
  const setStatus = useCallback((id: string, status: UploadStatus) => {
    if (alive.current) setStatuses((s) => ({ ...s, [id]: status }));
  }, []);
  const refresh = useCallback(async () => {
    const local = await listQueuedVideos(userId).catch(() => []);
    for (const row of local) if (!row.deleting) memoryOnly.current.delete(row.video.id);
    for (const row of local) if (!row.deleting) memory.current.set(row.video.id, row.blob);
    let cloud: SavedVideo[] | null = null;
    if (navigator.onLine && verified) {
      try {
        cloud = await listCloudVideos(userId);
      } catch {
        /* retry later */
      }
    }
    if (!alive.current) return;
    setVideos((previous) =>
      recentVideos(
        [
          ...new Map(
            [
              ...(cloud ?? previous),
              ...local.filter((r) => !r.deleting).map((r) => r.video),
              ...memoryOnly.current.values(),
            ].map((v) => [v.id, v]),
          ).values(),
        ].filter(
          (v) =>
            !deleted.current.has(v.id) && !local.some((r) => r.deleting && r.video.id === v.id),
        ),
        userId,
      ),
    );
    for (const v of cloud ?? []) {
      if (!local.some((row) => row.video.id === v.id))
        setStatuses((s) =>
          s[v.id]?.state === "saved" || s[v.id]?.state === "local-failed"
            ? s
            : { ...s, [v.id]: { state: "listed", progress: 100 } },
        );
    }
    for (const row of local)
      if (!row.deleting)
        setStatuses((s) =>
          s[row.video.id] ? s : { ...s, [row.video.id]: { state: "waiting", progress: 0 } },
        );
  }, [userId, verified]);
  const process = useCallback(async () => {
    if (running.current || !navigator.onLine || !verified) return;
    running.current = true;
    try {
      const queue = await listQueuedVideos(userId);
      for (const row of queue) {
        if (!alive.current || !navigator.onLine) break;
        if (row.deleting) {
          try {
            await deleteCloudVideo(row.video);
            await removeQueuedVideo(row.video.id);
          } catch {
            /* scheduled cleanup retries */
          }
          continue;
        }
        if (deleted.current.has(row.video.id)) continue;
        if (expiresAt(row.video) <= Date.now()) {
          await removeQueuedVideo(row.video.id);
          continue;
        }
        const controller = new AbortController();
        active.current = controller;
        try {
          setStatus(row.video.id, { state: "saving", progress: 0 });
          const guard = () => {
            if (
              controller.signal.aborted ||
              !alive.current ||
              !navigator.onLine ||
              deleted.current.has(row.video.id) ||
              row.video.userId !== userId
            )
              throw new Error("Paused");
          };
          await syncVideo(row.video, row.blob, {
            guard,
            reserve: () => reserveVideo(row.video),
            readRemote: () => downloadCloudVideo(row.video),
            upload: async () => {
              const { uploadVideo } = await import("./video-upload");
              guard();
              await uploadVideo(
                row.video,
                row.blob,
                (progress) =>
                  setStatus(row.video.id, { state: "saving", progress: Math.min(99, progress) }),
                controller.signal,
              );
            },
            finish: () => finishVideo(row.video.id, userId),
            removeLocal: () => removeUploadedVideo(row.video.id, userId),
          });
          guard();
          setStatus(row.video.id, { state: "saved", progress: 100 });
        } catch {
          if (!deleted.current.has(row.video.id))
            setStatus(row.video.id, {
              state: navigator.onLine && !controller.signal.aborted ? "failed" : "waiting",
              progress: 0,
            });
        } finally {
          active.current = null;
        }
      }
      await refresh();
    } catch {
      /* Device storage/network errors never affect the roulette. */
    } finally {
      running.current = false;
    }
  }, [userId, verified, refresh, setStatus]);
  useEffect(() => {
    alive.current = true;
    void refresh().catch(() => undefined);
    void process();
    const resume = () => {
      void refresh().catch(() => undefined);
      void process();
    };
    const pause = () => active.current?.abort();
    const timer = window.setInterval(resume, 30000);
    window.addEventListener("online", resume);
    window.addEventListener("offline", pause);
    window.addEventListener("pageshow", resume);
    return () => {
      alive.current = false;
      active.current?.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", pause);
      window.removeEventListener("pageshow", resume);
    };
  }, [process, refresh]);
  const enqueue = async (video: SavedVideo, blob: Blob) => {
    if (
      video.userId !== userId ||
      deleted.current.has(video.id) ||
      persisting.current.has(video.id) ||
      expiresAt(video) <= Date.now()
    )
      return;
    persisting.current.add(video.id);
    memory.current.set(video.id, blob);
    memoryOnly.current.set(video.id, video);
    setVideos((rows) => recentVideos([video, ...rows.filter((v) => v.id !== video.id)], userId));
    setStatus(video.id, { state: "waiting", progress: 0 });
    try {
      await putQueuedVideo({ video, blob });
      memoryOnly.current.delete(video.id);
      void navigator.storage?.persist?.().catch(() => false);
      void process();
    } catch {
      setStatus(video.id, { state: "local-failed", progress: 0 });
      toast.error("Não há espaço para guardar o vídeo aqui. Salve no celular antes de fechar.");
    } finally {
      persisting.current.delete(video.id);
    }
  };
  return (
    <Context.Provider
      value={{
        videos,
        statuses,
        enqueue,
        retry: async (video) => {
          if (
            video.userId !== userId ||
            deleted.current.has(video.id) ||
            persisting.current.has(video.id) ||
            running.current ||
            expiresAt(video) <= Date.now()
          )
            return;
          const local = memoryOnly.current.get(video.id);
          if (local) {
            const blob = memory.current.get(video.id);
            if (blob) await enqueue(local, blob);
          } else if (navigator.onLine && verified) await process();
        },
        load: async (video) => memory.current.get(video.id) ?? (await downloadCloudVideo(video)),
        remove: async (video) => {
          if (video.userId !== userId || persisting.current.has(video.id)) return false;
          deleted.current.add(video.id);
          active.current?.abort();
          try {
            await putQueuedVideo({
              video,
              blob: memory.current.get(video.id) ?? new Blob(),
              deleting: true,
            });
            if (navigator.onLine && verified) {
              await deleteCloudVideo(video);
              await removeQueuedVideo(video.id);
            }
            memory.current.delete(video.id);
            memoryOnly.current.delete(video.id);
            setVideos((rows) => rows.filter((v) => v.id !== video.id));
            return true;
          } catch {
            toast.error("Não deu para apagar agora. Tente novamente.");
            return false;
          }
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useVideos(): Videos {
  const v = useContext(Context);
  if (!v) throw new Error("Vídeos indisponíveis");
  return v;
}
export function uploadText(status: UploadStatus | undefined): string {
  if (status?.state === "saved") return "Salvo na nuvem — bytes conferidos ✓";
  if (status?.state === "listed") return "Registro na nuvem — confira o vídeo";
  if (status?.state === "failed")
    return "Envio não confirmado. Cópia local mantida. Tente novamente.";
  if (status?.state === "saving") return `Salvando na nuvem... ${status.progress}%`;
  if (status?.state === "local-failed") return "Salve no celular antes de fechar";
  return "Aguardando envio à nuvem";
}
