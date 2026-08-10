"use client";

import { ShareNetworkIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { useToastManager } from "@/components/ui/toast";

export default function ShareLinkButton() {
  const toastManager = useToastManager();

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);

    toastManager.add({
      title: "Link copied successfully",
      timeout: 3000,
      type: "success",
    });
  };

  return (
    <Button type="button" variant="outline" onClick={handleCopyLink}>
      <ShareNetworkIcon />
      Copy link to share
    </Button>
  );
}
