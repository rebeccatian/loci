import { useMutation } from "@tanstack/react-query";
import { SignOutIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { scrapbooksApi } from "@/lib/api/scrapbooks";

export default function ForgetAccess({
  slug,
  isPrivate,
  onForgotten,
}: {
  slug: string;
  isPrivate: boolean;
  onForgotten: () => void;
}) {
  const lock = useMutation({
    mutationFn: () => scrapbooksApi.lock(slug),
    onSuccess: onForgotten,
  });

  return (
    <Dialog
      onOpenChange={(open, details) => {
        if (!open && lock.isPending) return details.cancel();
        if (lock.isError) lock.reset();
      }}
    >
      <DialogTrigger render={<Button variant="link" className="px-0" />}>
        <SignOutIcon /> Clear Edit Access
      </DialogTrigger>
      <DialogContent className="border border-foreground">
        <DialogTitle>Forget access in this browser?</DialogTitle>
        <p className="text-sm">
          This clears saved access to this scrapbook across all tabs in this
          browser.
          {isPrivate
            ? " You’ll need a PIN to open it again."
            : " Anyone can still view it, but editing will require the editor PIN."}
        </p>
        {lock.error && (
          <p role="alert" className="text-sm text-destructive">
            {lock.error.message}
          </p>
        )}
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={lock.isPending} />}
          >
            Cancel
          </DialogClose>
          <Button disabled={lock.isPending} onClick={() => lock.mutate()}>
            Forget access
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
