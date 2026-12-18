import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

import './workout-management-dialog.css';

interface Props {
  title: string;
  disabled?: boolean;
  onCancel: () => void;
  children: ReactNode;
}

export default function WorkoutManagementDialog({
  title,
  disabled = false,
  onCancel,
  children,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="workout-management-dialog"
      aria-label={title}
      aria-busy={disabled}
      onCancel={event => {
        event.preventDefault();

        if (!disabled) {
          onCancel();
        }
      }}
    >
      {children}
    </dialog>
  );
}
