"use client";

import { Toast } from "@base-ui/react/toast";
import { CheckCircleIcon, WarningIcon, XIcon } from "@phosphor-icons/react";

export function Toaster() {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal>
      <Toast.Viewport className="fixed inset-x-4 bottom-4 z-50 mx-auto grid max-w-sm gap-2 sm:inset-s-auto sm:w-full">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className="border border-border bg-popover text-popover-foreground shadow-lg transition duration-200 data-starting-style:translate-y-3 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none"
          >
            <Toast.Content className="flex items-center gap-3 p-4">
              {toast.type === "success" ? (
                <CheckCircleIcon aria-hidden />
              ) : (
                <WarningIcon aria-hidden />
              )}
              <Toast.Title className="flex-1 text-sm font-medium" />
              <Toast.Close
                aria-label="Dismiss notification"
                className="grid size-8 place-items-center"
              >
                <XIcon />
              </Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}
