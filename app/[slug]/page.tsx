import GoogleMapDisplay from "@/components/custom/map/google-map-display";
import { MemoriesProvider } from "@/components/custom/map/memories-context";
import ShareLinkButton from "@/components/custom/map/share-link-button";

export default function MainMapDisplay() {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? "";
  const data = [];

  return (
    <main className="map-page flex min-h-0 flex-1 flex-col gap-4 px-6 pb-6">
      <MemoriesProvider>
        <GoogleMapDisplay apiKey={googleMapsApiKey} isFirstEntry={data.length ? false : true}/>
        <div className="flex shrink-0 justify-end">
          <ShareLinkButton />
        </div>
      </MemoriesProvider>
    </main>
  )
};
