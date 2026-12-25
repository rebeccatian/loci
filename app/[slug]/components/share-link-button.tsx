"use client";

import { useState, type ReactNode } from "react";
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
  const [message, setMessage] = useState("");
  const viewLink = `${origin}/${encodeURIComponent(slug)}`;

  async function copyLink(label: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setMessage(`${label} copied.`);
    } catch {
      setMessage("Select the link above and copy it manually.");
    }
  }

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
            onClick={() => copyLink(label, url)}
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
        setMessage("");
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
          {message}
        </p>
        {children && <div className="border-t pt-2">{children}</div>}
      </DialogContent>
    </Dialog>
  );
}
