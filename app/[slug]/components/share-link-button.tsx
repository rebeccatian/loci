"use client";

import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { CopyIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type ShareLinkProps = {
  children?: ReactNode;
  slug: string;
  editMode: boolean;
  isPrivate: boolean;
};

export default function ShareLinkButton({
  children,
  slug,
  editMode,
  isPrivate,
}: ShareLinkProps) {
  const [origin, setOrigin] = useState("");
  const copy = useMutation({
    mutationFn: async ({ label, url }: { label: string; url: string }) => {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        return `${label} copied.`;
      }

      const input = document.getElementById(url);
      if (!(input instanceof HTMLInputElement))
        throw new Error("Link unavailable");
      input.focus();
      input.select();
      return `${label} selected. Use your device’s Copy command.`;
    },
  });
  const viewLink = `${origin}/${encodeURIComponent(slug)}`;

  function linkField(label: string, url: string, hint: string) {
    return (
      <div className="space-y-1">
        <label className="text-sm font-semibold" htmlFor={url}>
          {label}
        </label>
        <div className="flex gap-2">
          <input
            id={url}
            className="min-w-0 flex-1 border bg-background px-2 text-sm"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button
            variant="outline"
            aria-label={`Copy ${label.toLowerCase()}`}
            disabled={copy.isPending}
            onClick={() => copy.mutate({ label, url })}
          >
            <CopyIcon /> Copy
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
    );
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setOrigin(window.location.origin);
        copy.reset();
      }}
    >
      <DialogTrigger
        render={<Button variant="outline" className="text-primary" />}
      >
        <ShareNetworkIcon /> Share
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>Share scrapbook</DialogTitle>
        {linkField(
          "View link",
          viewLink,
          isPrivate
            ? "Viewers need the private scrapbook PIN."
            : "Anyone with this link can view the scrapbook.",
        )}
        {editMode &&
          linkField(
            "Edit link",
            `${viewLink}/edit`,
            "Editors need the editor PIN to make changes.",
          )}
        {(editMode || isPrivate) && (
          <p className="text-sm">
            Share PINs separately. Links never include them.
          </p>
        )}
        <p role="status" className="text-sm font-semibold empty:hidden">
          {copy.isError
            ? `Bad news we couldn’t copy automatically. Good news you can just select the ${copy.variables.label.toLowerCase()} above and copy it manually!`
            : copy.data}
        </p>
        {children && <div className="border-t pt-2">{children}</div>}
      </DialogContent>
    </Dialog>
  );
}
