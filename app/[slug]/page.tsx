import GoogleMapDisplay from "@/components/custom/map/google-map-display";
import { MemoriesProvider } from "@/components/custom/map/memories-context";
import ShareLinkButton from "@/components/custom/map/share-link-button";

export default function MainMapDisplay() {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? "";
  const data = [];

  return (
    <main className="px-6 pb-6 flex flex-col gap-4">
      <MemoriesProvider>
        <div className="flex justify-end">
          <ShareLinkButton />
        </div>
        <GoogleMapDisplay apiKey={googleMapsApiKey} isFirstEntry={data.length ? false : true}/>
      </MemoriesProvider>
    </main>
  )
};
