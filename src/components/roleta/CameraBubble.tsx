import { SwitchCamera } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import type { CameraSide } from "@/lib/roleta";
import { cn } from "@/lib/utils";
import { sideForCenter } from "@/lib/video";

interface Props {
  stream: MediaStream;
  mirrored: boolean;
  side: CameraSide;
  onSideChange: (side: CameraSide) => void;
  onFlip: () => void;
  flipping: boolean;
}

/** Round selfie bubble in a top corner of the stage; drag it to the other corner. */
export function CameraBubble({ stream, mirrored, side, onSideChange, onFlip, flipping }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const drag = useRef<{ startX: number } | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.srcObject = stream;
    void v.play().catch(() => undefined);
  }, [stream]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { startX: e.clientX };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) setDx(e.clientX - drag.current.startX);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    const stage = e.currentTarget.closest("section");
    const r = e.currentTarget.getBoundingClientRect();
    setDragging(false);
    setDx(0);
    if (!stage) return;
    const s = stage.getBoundingClientRect();
    const next = sideForCenter(r.left + r.width / 2, s.left, s.width);
    if (next !== side) onSideChange(next);
  };

  return (
    <div
      className={cn(
        "absolute top-[2.5cqh] z-30 h-[12cqh] w-[12cqh] cursor-grab touch-none select-none",
        side === "left" ? "left-[4cqw]" : "right-[4cqw]",
        !dragging && "transition-transform duration-200",
      )}
      style={{ transform: `translateX(${dx}px)` }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      aria-label="Sua câmera. Arraste para o outro canto."
    >
      <span
        data-rec="box"
        className="block h-full w-full rounded-full bg-gold p-[0.5cqh] shadow-gold"
      >
        <video
          ref={videoRef}
          data-rec="camera"
          data-mirror={mirrored ? "1" : "0"}
          muted
          playsInline
          autoPlay
          className={cn(
            "pointer-events-none h-full w-full rounded-full bg-night object-cover",
            mirrored && "-scale-x-100",
          )}
        />
      </span>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onFlip}
        disabled={flipping}
        aria-label="Trocar câmera da frente e de trás"
        className={cn(
          "absolute -top-[0.6cqh] flex h-9 w-9 items-center justify-center rounded-full border-2 border-gold bg-night text-gold shadow-card disabled:opacity-60",
          side === "left" ? "-left-[2.5cqw]" : "-right-[2.5cqw]",
        )}
      >
        <SwitchCamera className="h-5 w-5" />
      </button>
    </div>
  );
}
