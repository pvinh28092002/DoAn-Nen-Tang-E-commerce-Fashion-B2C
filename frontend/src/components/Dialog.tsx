import { useLayoutEffect, useRef, type ReactNode } from "react";

export default function Dialog({ children, label, onDismiss, className }: {
  children: ReactNode;
  label: string;
  onDismiss: () => void;
  className: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={label} className={className}
      onCancel={event => {
        event.preventDefault();
        onDismiss();
      }}>
      {children}
    </dialog>
  );
}
