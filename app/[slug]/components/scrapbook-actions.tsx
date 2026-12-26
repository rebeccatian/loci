"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { LockIcon, LockOpenIcon, SignOutIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import NumberInput, {
  PASSCODE_LENGTH,
} from "@/components/custom/inputs/number-input";
import SwitchButton from "@/components/custom/switches/switch-text";
import { scrapbooksApi, type ScrapbookLookup } from "@/lib/api/scrapbooks";
import ShareLinkButton from "./share-link-button";

const privacyLabels = [
  <span key="public" className="flex items-center gap-1">
    <LockOpenIcon size={18} /> Public
  </span>,
  <span key="private" className="flex items-center gap-1">
    <LockIcon size={18} /> Private
  </span>,
];

function PrivacySwitch({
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

  const action = isPrivate ? "Make public" : "Make private";
  const title = changingPin ? "Change private scrapbook PIN" : action;

  return (
    <>
      <SwitchButton
        accessibleLabel="Private scrapbook"
        checked={isPrivate}
        labels={privacyLabels}
        onChange={() => setOpen(true)}
      />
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
              if (
                privacy.isPending ||
                (needsPin && pin.length !== PASSCODE_LENGTH)
              )
                return;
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
              <Button
                type="submit"
                disabled={
                  privacy.isPending ||
                  (needsPin && pin.length !== PASSCODE_LENGTH)
                }
              >
                {privacy.isPending ? "Saving…" : title}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function notifyOtherTabs(slug: string) {
  if (!("BroadcastChannel" in window)) return;
  const channel = new BroadcastChannel(`loci:access:${slug}`);
  channel.postMessage("refresh");
  channel.close();
}

function ForgetAccess({
  slug,
  isPrivate,
}: {
  slug: string;
  isPrivate: boolean;
}) {
  const lock = useMutation({
    mutationFn: () => scrapbooksApi.lock(slug),
    onSuccess: () => {
      notifyOtherTabs(slug);
      window.location.replace("/");
    },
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

export default function ScrapbookActions({
  scrapbook,
  editMode,
}: {
  scrapbook: ScrapbookLookup;
  editMode: boolean;
}) {
  const { slug, is_private: isPrivate } = scrapbook;
  const router = useRouter();

  useEffect(() => {
    const channel =
      "BroadcastChannel" in window
        ? new BroadcastChannel(`loci:access:${slug}`)
        : null;
    if (channel) channel.onmessage = () => router.refresh();
    function onRestore(event: PageTransitionEvent) {
      if (event.persisted) router.refresh();
    }
    window.addEventListener("pageshow", onRestore);
    return () => {
      channel?.close();
      window.removeEventListener("pageshow", onRestore);
    };
  }, [router, slug]);

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-4 gap-y-1 bg-[url('/nature.jpg')] bg-cover px-3 py-2">
      {editMode && (
        <PrivacySwitch
          key={String(isPrivate)}
          slug={slug}
          isPrivate={isPrivate}
          onSaved={() => {
            notifyOtherTabs(slug);
            router.refresh();
          }}
        />
      )}
      <ShareLinkButton slug={slug} editMode={editMode} isPrivate={isPrivate}>
        {editMode && <ForgetAccess slug={slug} isPrivate={isPrivate} />}
      </ShareLinkButton>
    </div>
  );
}
