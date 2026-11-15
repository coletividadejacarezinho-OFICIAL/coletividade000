import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";

interface ConfirmButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  children: ReactNode;
  confirmLabel?: ReactNode;
  onConfirm: () => void;
}

/** First tap arms the button; a second tap within 3 seconds confirms. */
export function ConfirmButton({
  children,
  confirmLabel = "Toque de novo para confirmar",
  onConfirm,
  variant = "danger",
  ...props
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <Button
      {...props}
      variant={armed ? "destructive" : variant}
      onClick={() => {
        if (armed) {
          window.clearTimeout(timer.current);
          setArmed(false);
          onConfirm();
          return;
        }
        setArmed(true);
        timer.current = window.setTimeout(() => setArmed(false), 3000);
      }}
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}
