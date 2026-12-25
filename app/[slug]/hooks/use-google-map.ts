import { useEffect, useRef, useState } from "react";
import { type GoogleMapInstance, loadGoogleMaps } from "@/lib/google-maps";

const defaultCenter = { lat: 40.7128, lng: -74.006 };

export function useGoogleMap(
  apiKey: string,
  mapId: string,
  onReady: () => void,
) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<GoogleMapInstance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let tiles: { remove: () => void } | undefined;

    if (!apiKey) {
      onReady();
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
        tiles = nextMap.addListener("tilesloaded", () => {
          tiles?.remove();
          onReady();
        });
        setMap(nextMap);
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setError(loadError.message);
          onReady();
        }
      });

    return () => {
      isMounted = false;
      tiles?.remove();
    };
  }, [apiKey, mapId, onReady]);

  return {
    mapContainerRef,
    map,
    error: apiKey ? error : "Google Maps API key is missing.",
  };
}
