import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function useAccessSync(slug: string) {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const router = useRouter();

  useEffect(() => {
    const channel =
      "BroadcastChannel" in window
        ? new BroadcastChannel(`loci:access:${slug}`)
        : null;
    channelRef.current = channel;
    if (channel) channel.onmessage = () => router.refresh();
    function onRestore(event: PageTransitionEvent) {
      if (event.persisted) router.refresh();
    }
    window.addEventListener("pageshow", onRestore);
    return () => {
      channelRef.current = null;
      channel?.close();
      window.removeEventListener("pageshow", onRestore);
    };
  }, [router, slug]);

  function notifyOtherTabs() {
    channelRef.current?.postMessage("refresh");
  }

  function refreshAccess() {
    notifyOtherTabs();
    router.refresh();
  }

  function forgetAccess() {
    notifyOtherTabs();
    window.location.replace("/");
  }

  return { refreshAccess, forgetAccess };
}
