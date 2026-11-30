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
    <Button variant="outline" onClick={copyLink}>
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
