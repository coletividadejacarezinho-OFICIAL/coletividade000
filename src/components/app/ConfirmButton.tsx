import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";

interface ConfirmButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  children: ReactNode;
  confirmLabel?: ReactNode;
  onConfirm: () => void | Promise<unknown>;
  confirmation?: string;
}

/** First tap arms the button; a second tap within 3 seconds confirms. */
export function ConfirmButton({
  children,
  confirmLabel = "Toque de novo para confirmar",
  onConfirm,
  variant = "danger",
  confirmation,
  ...props
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <Button
      {...props}
      variant={armed ? "destructive" : variant}
      disabled={props.disabled || saving}
      onClick={async () => {
        if (savingRef.current) return;
        if (armed) {
          window.clearTimeout(timer.current);
          setArmed(false);
          if (confirmation && !window.confirm(confirmation)) return;
          savingRef.current = true;
          setSaving(true);
          try {
            await onConfirm();
          } finally {
            savingRef.current = false;
            setSaving(false);
          }
          return;
        }
        setArmed(true);
        timer.current = window.setTimeout(() => setArmed(false), 3000);
      }}
    >
      {saving ? "Salvando..." : armed ? confirmLabel : children}
    </Button>
  );
}
