import MemoryBrowser from "@/app/[slug]/components/memory-browser";
import QueryProvider from "../query-provider";
import ShareLinkButton from "@/app/[slug]/components/share-link-button";

export default function MainMapDisplay() {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? "";
  const googleMapsMapId =
    process.env.GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID";

  return (
    <main className="map-page mt-6 flex min-h-0 flex-1 flex-col gap-4 px-6 pb-6">
      <QueryProvider>
        <MemoryBrowser apiKey={googleMapsApiKey} mapId={googleMapsMapId} />
        <div className="flex shrink-0 justify-end">
          <ShareLinkButton />
        </div>
      </QueryProvider>
    </main>
  );
}
