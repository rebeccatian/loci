import GoogleMapDisplay from "@/app/[slug]/components/google-map-display";
import { MemoriesProvider } from "@/app/[slug]/memories-context";
import ShareLinkButton from "@/app/[slug]/components/share-link-button";

export default function MainMapDisplay() {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? "";
  const googleMapsMapId = process.env.GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID";

  return (
    <main className="map-page mt-6 flex min-h-0 flex-1 flex-col gap-4 px-6 pb-6">
      <MemoriesProvider>
        <GoogleMapDisplay apiKey={googleMapsApiKey} mapId={googleMapsMapId} />
        <div className="flex shrink-0 justify-end">
          <ShareLinkButton />
        </div>
      </MemoriesProvider>
    </main>
  )
};
