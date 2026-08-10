import GoogleMapDisplay from "@/components/custom/map/google-map-display";

export default function MainMapDisplay() {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? "";
  const data = [];

  return (
    <main className="px-6 pb-6">
      <GoogleMapDisplay apiKey={googleMapsApiKey} isFirstEntry={data.length ? false : true}/>
    </main>
  )
};
