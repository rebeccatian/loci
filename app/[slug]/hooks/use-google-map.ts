import { useEffect, useRef, useState } from "react";
import { type GoogleMapInstance, loadGoogleMaps } from "@/lib/google-maps";

const defaultCenter = { lat: 40.7128, lng: -74.006 };

export function useGoogleMap(apiKey: string, mapId: string) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<GoogleMapInstance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (!apiKey) {
      return;
    }

    loadGoogleMaps(apiKey)
      .then(() => {
        if (!isMounted || !mapContainerRef.current) {
          return;
        }

        const maps = window.google?.maps;
        if (!maps?.marker?.AdvancedMarkerElement) {
          throw new Error("Google Maps markers could not be loaded.");
        }

        const nextMap = new maps.Map(mapContainerRef.current, {
          center: defaultCenter,
          mapId,
          zoom: 12,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        setMap(nextMap);
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setError(loadError.message);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [apiKey, mapId]);

  return {
    mapContainerRef,
    map,
    error: apiKey ? error : "Google Maps API key is missing.",
  };
}
