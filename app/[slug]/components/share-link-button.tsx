"use client";

import { Toast } from "@base-ui/react/toast";
import { ShareNetworkIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toast";

function CopyLinkButton() {
  const manager = Toast.useToastManager();

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      manager.add({ title: "Link copied successfully", type: "success" });
    } catch {
      manager.add({ title: "Copy the link from your address bar.", type: "error" });
    }
  }

  return (
    <Button
      variant="outline"
      className="border-primary text-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-primary dark:border-teal-300 dark:text-teal-300 dark:hover:border-primary dark:hover:text-primary-foreground dark:focus-visible:outline-teal-300"
      onClick={copyLink}
    >
      <ShareNetworkIcon />
      Copy link to share
    </Button>
  );
}

export default function ShareLinkButton() {
  return (
    <Toast.Provider timeout={3000} limit={1}>
      <CopyLinkButton />
      <Toaster />
    </Toast.Provider>
  );
}
