import { Dialog as Modal } from "@base-ui/react/dialog";
import type { ComponentProps } from "react";
import { XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export const Dialog = Modal.Root;
export const DialogClose = Modal.Close;
export const DialogTrigger = Modal.Trigger;

export function DialogContent({
  children,
  className,
  keepMounted,
  ...props
}: Modal.Popup.Props & Pick<Modal.Portal.Props, "keepMounted">) {
  return (
    <Modal.Portal keepMounted={keepMounted}>
      <Modal.Backdrop className="fixed inset-0 z-50 bg-black/30" />
      <Modal.Popup
        className={cn(
          "fixed left-1/2 top-1/2 z-50 box-border w-[calc(100%-2rem)] max-w-md min-w-0 -translate-x-1/2 -translate-y-1/2 space-y-4 overflow-x-hidden bg-popover p-4 text-popover-foreground shadow-lg sm:p-6",
          className,
        )}
        {...props}
      >
        {children}
        <Modal.Close
          aria-label="Close"
          className="absolute inset-e-4 top-4 grid size-8 place-items-center"
        >
          <XIcon />
        </Modal.Close>
      </Modal.Popup>
    </Modal.Portal>
  );
}

export function DialogTitle({ className, ...props }: Modal.Title.Props) {
  return (
    <Modal.Title
      className={cn("font-heading text-2xl", className)}
      {...props}
    />
  );
}

export function DialogHeader(props: ComponentProps<"header">) {
  return <header {...props} />;
}

export function DialogFooter({
  className,
  ...props
}: ComponentProps<"footer">) {
  return (
    <footer className={cn("flex justify-end gap-2", className)} {...props} />
  );
}
