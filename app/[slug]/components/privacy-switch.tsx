import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { LockIcon, LockOpenIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import NumberInput, {
  PASSCODE_LENGTH,
} from "@/components/custom/inputs/number-input";
import SwitchButton from "@/components/custom/switches/switch-text";
import { scrapbooksApi } from "@/lib/api/scrapbooks";

export default function PrivacySwitch({
  slug,
  isPrivate,
  onSaved,
}: {
  slug: string;
  isPrivate: boolean;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [changingPin, setChangingPin] = useState(false);
  const needsPin = !isPrivate || changingPin;
  const privacy = useMutation({
    mutationFn: (value: string | null) => scrapbooksApi.setPrivacy(slug, value),
    gcTime: 0,
    onSuccess: () => {
      onSaved();
      close();
    },
  });

  function close() {
    setOpen(false);
    setPin("");
    setChangingPin(false);
    privacy.reset();
  }

  const disabled =
    privacy.isPending || (needsPin && pin.length !== PASSCODE_LENGTH);
  const Icon = isPrivate ? LockIcon : LockOpenIcon;
  const action = isPrivate ? "Make public" : "Make private";
  const title = changingPin ? "Change private scrapbook PIN" : action;

  return (
    <>
      <SwitchButton
        accessibleLabel="Private scrapbook"
        checked={isPrivate}
        onChange={() => setOpen(true)}
      >
        <span className="flex items-center gap-1">
          <Icon size={18} /> {isPrivate ? "Private" : "Public"}
        </span>
      </SwitchButton>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !privacy.isPending) close();
        }}
      >
        <DialogContent>
          <DialogTitle className="pe-7">{title}</DialogTitle>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (disabled) return;
              privacy.mutate(needsPin ? pin : null);
            }}
          >
            {needsPin ? (
              <Field>
                <FieldLabel htmlFor="viewer-pin">
                  Private scrapbook PIN
                </FieldLabel>
                <NumberInput
                  id="viewer-pin"
                  value={pin}
                  onChange={(value) => {
                    if (privacy.isPending) return;
                    privacy.reset();
                    setPin(value);
                  }}
                  aria-invalid={privacy.isError}
                />
                <p className="text-sm text-muted-foreground">
                  Lock up your secrets! Choose a four digit PIN different from
                  your editor PIN. Anyone trying to view will need this PIN to
                  open your scrapbook.
                </p>
              </Field>
            ) : (
              <>
                <p className="text-sm">
                  Anyone with this link will be able to view this scrapbook!
                  Editing will still require the editor PIN.
                </p>
                <Button
                  variant="link"
                  className="px-0"
                  disabled={privacy.isPending}
                  onClick={() => {
                    privacy.reset();
                    setChangingPin(true);
                  }}
                >
                  Change private PIN instead
                </Button>
              </>
            )}
            {privacy.error && (
              <p role="alert" className="text-sm text-destructive">
                {privacy.error.message}
              </p>
            )}
            <DialogFooter>
              <DialogClose
                render={
                  <Button variant="outline" disabled={privacy.isPending} />
                }
              >
                Cancel
              </DialogClose>
              <Button type="submit" disabled={disabled}>
                {privacy.isPending ? "Saving…" : title}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
